import {
  PaintPanelReading,
  PaintStatus,
  PowertrainType,
  SidewallCondition,
  Step3MetersState,
  TyreConditionReading,
  TyrePositionId,
} from '../types/pdi';

export interface MetalPanelMeta {
  id: string;
  label: string;
  zone: string;
}

export const METAL_BODY_PANELS: MetalPanelMeta[] = [
  { id: 'bonnet', label: 'Bonnet / Hood', zone: 'Front' },
  { id: 'roof', label: 'Roof Panel', zone: 'Top' },
  { id: 'fl-fender', label: 'FL Fender', zone: 'Left' },
  { id: 'fr-fender', label: 'FR Fender', zone: 'Right' },
  { id: 'fl-door', label: 'FL Door', zone: 'Left' },
  { id: 'fr-door', label: 'FR Door', zone: 'Right' },
  { id: 'rl-door', label: 'RL Door', zone: 'Left' },
  { id: 'rr-door', label: 'RR Door', zone: 'Right' },
  { id: 'l-quarter', label: 'Left Quarter Panel', zone: 'Left' },
  { id: 'r-quarter', label: 'Right Quarter Panel', zone: 'Right' },
  { id: 'boot', label: 'Boot / Tailgate', zone: 'Rear' },
];

export interface TyrePositionMeta {
  id: TyrePositionId;
  label: string;
  axle: string;
}

export const TYRE_POSITIONS: TyrePositionMeta[] = [
  { id: 'FL', label: 'Front Left (FL)', axle: 'Front Axle' },
  { id: 'FR', label: 'Front Right (FR)', axle: 'Front Axle' },
  { id: 'RL', label: 'Rear Left (RL)', axle: 'Rear Axle' },
  { id: 'RR', label: 'Rear Right (RR)', axle: 'Rear Axle' },
  { id: 'Spare', label: 'Spare Tyre', axle: 'Boot / Sub-floor' },
];

export const SIDEWALL_OPTIONS: SidewallCondition[] = ['OK', 'Bulge', 'Cut'];

export const COMMON_OBD_MODULES = [
  'ECM / Engine',
  'BMS / HV Battery',
  'TCU / Transmission',
  'ABS / ESC',
  'BCM / Body Control',
  'SRS / Airbag',
  'EPS / Steering',
  'HVAC / Climate',
];

export function createInitialStep3State(baselineVoltageV = ''): Step3MetersState {
  const paint: Record<string, PaintPanelReading> = {};
  for (const panel of METAL_BODY_PANELS) {
    paint[panel.id] = {
      panelId: panel.id,
      top: '',
      mid: '',
      low: '',
    };
  }

  const tyres = {} as Record<TyrePositionId, TyreConditionReading>;
  for (const pos of TYRE_POSITIONS) {
    tyres[pos.id] = {
      position: pos.id,
      innerMm: '',
      centerMm: '',
      outerMm: '',
      dotCode: '',
      pressurePsi: '',
      sidewall: 'OK',
      notEquipped: false,
    };
  }

  return {
    paint,
    tyres,
    batteryObd: {
      restingVoltageV: baselineVoltageV,
      loadSohPercent: '',
      chargingVoltageV: '',
      zeroDtcsFound: false,
      dtcs: [],
    },
  };
}

export interface PaintPanelAnalysis {
  mean: number | null;
  enteredCount: number;
  status: PaintStatus;
  spotAlert: boolean;
}

export function analyzePaintPanel(reading: PaintPanelReading | undefined): PaintPanelAnalysis {
  if (!reading) {
    return { mean: null, enteredCount: 0, status: 'Pending', spotAlert: false };
  }

  const numericValues = [reading.top, reading.mid, reading.low]
    .map((val) => val.trim())
    .filter((val) => val !== '')
    .map((val) => Number(val))
    .filter((num) => !Number.isNaN(num) && num >= 0);

  if (numericValues.length === 0) {
    return { mean: null, enteredCount: 0, status: 'Pending', spotAlert: false };
  }

  const sum = numericValues.reduce((acc, v) => acc + v, 0);
  const mean = Math.round(sum / numericValues.length);
  const spotAlert = numericValues.some((v) => v > 220 || v < 70);

  let status: PaintStatus;
  if (mean > 220 || mean < 70) {
    status = 'Repaint / Filler Alert';
  } else if (mean > 150) {
    status = 'Thick / Polish';
  } else if (mean >= 80) {
    status = 'Factory';
  } else {
    // 70–79 µm boundary between Factory (~80–150) and Repaint/Filler (<70)
    status = 'Thin Clearcoat';
  }

  return {
    mean,
    enteredCount: numericValues.length,
    status,
    spotAlert,
  };
}

export interface TyreAnalysis {
  minTreadMm: number | null;
  lowTreadFlag: boolean;
  sidewallFlag: boolean;
  isFlagged: boolean;
  isComplete: boolean;
  dotDecoded: string | null;
}

export function decodeDotCode(dot: string): string | null {
  const clean = dot.trim();
  if (!/^\d{4}$/.test(clean)) return null;
  const week = Number(clean.slice(0, 2));
  const year = 2000 + Number(clean.slice(2, 4));
  if (week < 1 || week > 53) return null;
  return `Wk ${String(week).padStart(2, '0')} · ${year}`;
}

export function analyzeTyreReading(reading: TyreConditionReading | undefined): TyreAnalysis {
  if (!reading || reading.notEquipped) {
    return {
      minTreadMm: null,
      lowTreadFlag: false,
      sidewallFlag: false,
      isFlagged: false,
      isComplete: Boolean(reading?.notEquipped),
      dotDecoded: null,
    };
  }

  const depths = [reading.innerMm, reading.centerMm, reading.outerMm]
    .map((v) => v.trim())
    .filter((v) => v !== '')
    .map((v) => Number(v))
    .filter((n) => !Number.isNaN(n) && n >= 0);

  const minTreadMm = depths.length > 0 ? Math.min(...depths) : null;
  const lowTreadFlag = depths.some((d) => d < 3.0);
  const sidewallFlag = reading.sidewall !== 'OK';
  const isFlagged = lowTreadFlag || sidewallFlag;

  const isComplete =
    depths.length === 3 &&
    reading.dotCode.trim().length >= 4 &&
    reading.pressurePsi.trim() !== '' &&
    !Number.isNaN(Number(reading.pressurePsi));

  return {
    minTreadMm,
    lowTreadFlag,
    sidewallFlag,
    isFlagged,
    isComplete,
    dotDecoded: decodeDotCode(reading.dotCode),
  };
}

export function createSampleStep3State(
  powertrain: PowertrainType,
  baselineVoltageV: string
): Step3MetersState {
  const restingV = baselineVoltageV.trim() || (powertrain === 'EV' ? '12.64' : '12.56');

  return {
    paint: {
      bonnet: { panelId: 'bonnet', top: '116', mid: '121', low: '118' },
      roof: { panelId: 'roof', top: '112', mid: '115', low: '114' },
      'fl-fender': { panelId: 'fl-fender', top: '122', mid: '124', low: '119' },
      'fr-fender': { panelId: 'fr-fender', top: '120', mid: '118', low: '123' },
      'fl-door': { panelId: 'fl-door', top: '172', mid: '184', low: '178' }, // Thick/Polish (178 µm)
      'fr-door': { panelId: 'fr-door', top: '124', mid: '126', low: '121' },
      'rl-door': { panelId: 'rl-door', top: '119', mid: '122', low: '120' },
      'rr-door': { panelId: 'rr-door', top: '125', mid: '123', low: '127' },
      'l-quarter': { panelId: 'l-quarter', top: '128', mid: '132', low: '129' },
      'r-quarter': { panelId: 'r-quarter', top: '245', mid: '268', low: '252' }, // Repaint/Filler Alert (255 µm)
      boot: { panelId: 'boot', top: '118', mid: '122', low: '120' },
    },
    tyres: {
      FL: {
        position: 'FL',
        innerMm: '7.4',
        centerMm: '7.6',
        outerMm: '7.4',
        dotCode: '3426',
        pressurePsi: '36',
        sidewall: 'OK',
      },
      FR: {
        position: 'FR',
        innerMm: '7.5',
        centerMm: '7.6',
        outerMm: '7.3',
        dotCode: '3426',
        pressurePsi: '36',
        sidewall: 'OK',
      },
      RL: {
        position: 'RL',
        innerMm: '7.3',
        centerMm: '7.5',
        outerMm: '7.3',
        dotCode: '3326',
        pressurePsi: '35',
        sidewall: 'OK',
      },
      RR: {
        position: 'RR',
        innerMm: '2.8',
        centerMm: '6.9',
        outerMm: '7.0',
        dotCode: '3326',
        pressurePsi: '31',
        sidewall: 'Bulge',
      },
      Spare: {
        position: 'Spare',
        innerMm: '6.2',
        centerMm: '6.2',
        outerMm: '6.2',
        dotCode: '3026',
        pressurePsi: '60',
        sidewall: 'OK',
        notEquipped: false,
      },
    },
    batteryObd: {
      restingVoltageV: restingV,
      loadSohPercent: '96',
      chargingVoltageV: powertrain === 'EV' ? '14.32' : '14.18',
      zeroDtcsFound: false,
      dtcs: [
        {
          id: 'dtc-sample-1',
          code: powertrain === 'EV' ? 'U0423' : 'P0562',
          module: powertrain === 'EV' ? 'BMS / HV Battery' : 'BCM / Body Control',
          status: 'Stored',
          note:
            powertrain === 'EV'
              ? 'Historical low-voltage wake event logged during yard transport; inactive.'
              : 'Stored low system voltage event from factory transit mode; cleared & re-verified.',
        },
      ],
    },
  };
}
