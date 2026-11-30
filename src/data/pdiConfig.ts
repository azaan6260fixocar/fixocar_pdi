import {
  MissingRequirement,
  PowertrainType,
  Step1IntakeState,
  Step1ValidationSummary,
  ToolId,
  ToolReadinessState,
  VehicleIntakeData,
  VoltageAssessment,
} from '../types/pdi';

export const SAMPLE_IMAGE_PATHS = {
  ice: '/src/assets/images/vin_odometer_sample_1795937951938.jpg',
  ev: '/src/assets/images/vin_odometer_ev_sample_1795937955649.jpg',
} as const;

export interface ToolChecklistItem {
  id: ToolId;
  name: string;
  spec: string;
  calibrationNote: string;
}

export const TOOL_CHECKLIST_ITEMS: ToolChecklistItem[] = [
  {
    id: 'paintGauge',
    name: 'Digital Paint Thickness Gauge',
    spec: 'Fe / NFe dual substrate · 0–2000 µm',
    calibrationNote: 'Zeroed on reference shim',
  },
  {
    id: 'treadGauge',
    name: 'Digital Tyre Tread Gauge',
    spec: '0.01 mm resolution · 4 tyres + spare',
    calibrationNote: 'Zeroed on flat datum',
  },
  {
    id: 'multimeter',
    name: 'Multimeter',
    spec: 'True RMS DC/AC · continuity & load drop',
    calibrationNote: 'Leads & 10A fuse verified',
  },
  {
    id: 'batteryTester',
    name: '12V Battery Tester',
    spec: 'Resting voltage, CCA & ripple test',
    calibrationNote: 'Clamps clean & paired',
  },
  {
    id: 'obd2Scanner',
    name: 'OBD2 Scanner',
    spec: 'Full-system DTC scan & live PIDs',
    calibrationNote: 'Firmware current · battery charged',
  },
];

export interface PowertrainProtocol {
  type: PowertrainType;
  shortLabel: string;
  modeTitle: string;
  subtitle: string;
  focusHeading: string;
  checks: Array<{
    title: string;
    detail: string;
  }>;
  safetyNote: string;
}

export const POWERTRAIN_PROTOCOLS: Record<PowertrainType, PowertrainProtocol> = {
  EV: {
    type: 'EV',
    shortLabel: 'EV',
    modeTitle: 'EV Inspection Mode',
    subtitle: 'High-voltage battery, charging architecture, and thermal loop checks active.',
    focusHeading: 'Required EV Baseline Checks',
    checks: [
      {
        title: 'Underbody HV battery skid plate',
        detail: 'Inspect tray housing, protective plate fasteners, and jack-point rails for transit scrapes.',
      },
      {
        title: 'Charging port & weather seals',
        detail: 'Check AC/DC port pins, locking actuator engagement, dust cap fitment, and flap alignment.',
      },
      {
        title: 'HV cabling & orange loom routing',
        detail: 'Verify high-voltage conduit clips, protective sleeving, and isolation grommets under hood.',
      },
      {
        title: 'Thermal coolant & 12V auxiliary system',
        detail: 'Confirm battery/inverter coolant levels and 12V auxiliary resting state before wake-up.',
      },
    ],
    safetyNote: 'Visual & non-intrusive inspection only. Do not disconnect or probe orange HV harnesses.',
  },
  ICE: {
    type: 'ICE',
    shortLabel: 'ICE',
    modeTitle: 'ICE Inspection Mode',
    subtitle: 'Combustion engine bay fluids, mechanical ancillaries, and cold-start checks active.',
    focusHeading: 'Required ICE Baseline Checks',
    checks: [
      {
        title: 'Engine bay fluids & reservoirs',
        detail: 'Verify engine oil dipstick level/clarity, radiator coolant, brake fluid, and washer reservoir.',
      },
      {
        title: 'Drive belts, hoses & clamp torque',
        detail: 'Check serpentine belt tension, coolant hose collars, and oil cap / gasket seating for seepage.',
      },
      {
        title: 'Cold-start idle & alternator charge',
        detail: 'Measure resting 12V voltage before cranking, then confirm charging voltage rise after start.',
      },
      {
        title: 'Underbody sump & exhaust hangers',
        detail: 'Inspect oil pan drain plug, heat shields, and exhaust isolator mounts for yard damage.',
      },
    ],
    safetyNote: 'Ensure engine is cool before checking coolant expansion cap and oil dipstick level.',
  },
  AMT: {
    type: 'AMT',
    shortLabel: 'AMT',
    modeTitle: 'AMT Inspection Mode',
    subtitle: 'Engine bay fluids plus automated manual clutch and hydraulic actuator checks active.',
    focusHeading: 'Required ICE / AMT Baseline Checks',
    checks: [
      {
        title: 'Engine bay fluids & hydraulic reservoir',
        detail: 'Check engine oil, coolant, brake fluid, and dedicated AMT hydraulic fluid reservoir level.',
      },
      {
        title: 'Clutch & AMT actuator assembly',
        detail: 'Inspect electro-hydraulic actuator unit, accumulator lines, and seals for weeping or residue.',
      },
      {
        title: 'Actuator prime & shift calibration',
        detail: 'Listen for hydraulic pump prime on door open and verify smooth N-to-D/R creep engagement.',
      },
      {
        title: 'Battery load stability for TCU',
        detail: 'Confirm healthy 12V baseline; low voltage triggers false AMT transmission fault codes.',
      },
    ],
    safetyNote: 'Verify parking brake is engaged before testing AMT gear selector actuation in bay.',
  },
};

export const INITIAL_VEHICLE_DATA: VehicleIntakeData = {
  pdiId: '',
  customerId: '',
  customerName: '',
  customerEmail: '',
  whatsappNumber: '',
  inspectionLocation: '',
  make: '',
  model: '',
  variant: '',
  color: '',
  odometerKm: '',
  vinNumber: '',
  powertrain: 'ICE',
  pdiType: 'new_car',
};

export const INITIAL_TOOLS_STATE: ToolReadinessState = {
  paintGauge: false,
  treadGauge: false,
  multimeter: false,
  batteryTester: false,
  obd2Scanner: false,
};

export const INITIAL_STEP1_STATE: Step1IntakeState = {
  vehicle: INITIAL_VEHICLE_DATA,
  vinPhoto: null,
  tools: INITIAL_TOOLS_STATE,
  baselineVoltageV: '',
};

export const SAMPLE_PRESETS: Array<{ label: string; state: Step1IntakeState }> = [
  {
    label: 'EV Sample (VW ID.4 Pro)',
    state: {
      vehicle: {
        pdiId: 'PDI-2026-4801',
        customerId: 'CUST-10482',
        customerName: 'Rohan Deshmukh',
        customerEmail: 'rohan.deshmukh@example.com',
        whatsappNumber: '+91 98204 51732',
        inspectionLocation: 'Apex Volkswagen Delivery Bay — Bengaluru',
        make: 'Volkswagen',
        model: 'ID.4',
        variant: 'Pro Performance 77 kWh',
        color: 'Glacier White Metallic',
        odometerKm: '14',
        vinNumber: 'WVGZZZE23NK401234',
        powertrain: 'EV',
      },
      vinPhoto: {
        localPath: '/storage/emulated/0/DCIM/BayCheckPDI/VIN_ODO_EV_20261128_1042.jpg',
        previewUrl: SAMPLE_IMAGE_PATHS.ev,
        capturedAt: '10:42 AM · Local device storage',
        source: 'placeholder_capture',
        fileName: 'VIN_ODO_EV_20261128_1042.jpg',
      },
      tools: {
        paintGauge: true,
        treadGauge: true,
        multimeter: true,
        batteryTester: true,
        obd2Scanner: true,
      },
      baselineVoltageV: '12.64',
    },
  },
  {
    label: 'ICE Sample (BMW X3 xDrive30i)',
    state: {
      vehicle: {
        pdiId: 'PDI-2026-4802',
        customerId: 'CUST-10519',
        customerName: 'Ananya Kulkarni',
        customerEmail: 'ananya.kulkarni@example.com',
        whatsappNumber: '+91 98451 62089',
        inspectionLocation: 'Navnit Motors Stockyard — Hosur Road',
        make: 'BMW',
        model: 'X3',
        variant: 'xDrive30i M Sport',
        color: 'Alpine White',
        odometerKm: '18',
        vinNumber: 'WBA31AL03N5L87492',
        powertrain: 'ICE',
      },
      vinPhoto: {
        localPath: '/storage/emulated/0/DCIM/BayCheckPDI/VIN_ODO_ICE_20261128_1115.jpg',
        previewUrl: SAMPLE_IMAGE_PATHS.ice,
        capturedAt: '11:15 AM · Local device storage',
        source: 'placeholder_capture',
        fileName: 'VIN_ODO_ICE_20261128_1115.jpg',
      },
      tools: {
        paintGauge: true,
        treadGauge: true,
        multimeter: true,
        batteryTester: true,
        obd2Scanner: true,
      },
      baselineVoltageV: '12.56',
    },
  },
  {
    label: 'AMT Sample (Tata Nexon Fearless)',
    state: {
      vehicle: {
        pdiId: 'PDI-2026-4803',
        customerId: 'CUST-10544',
        customerName: 'Vikramaditya Nair',
        customerEmail: 'vikram.nair@example.com',
        whatsappNumber: '+91 97412 88340',
        inspectionLocation: 'KHT Motors PDI Yard — Whitefield',
        make: 'Tata',
        model: 'Nexon',
        variant: 'Fearless+ S 1.2 Turbo AMT',
        color: 'Daytona Grey',
        odometerKm: '18',
        vinNumber: 'MAT627149RKP41802',
        powertrain: 'AMT',
      },
      vinPhoto: {
        localPath: '/storage/emulated/0/DCIM/BayCheckPDI/VIN_ODO_AMT_20261128_1148.jpg',
        previewUrl: SAMPLE_IMAGE_PATHS.ice,
        capturedAt: '11:48 AM · Local device storage',
        source: 'placeholder_capture',
        fileName: 'VIN_ODO_AMT_20261128_1148.jpg',
      },
      tools: {
        paintGauge: true,
        treadGauge: true,
        multimeter: true,
        batteryTester: true,
        obd2Scanner: true,
      },
      baselineVoltageV: '12.48',
    },
  },
];

export function assessBaselineVoltage(rawValue: string): VoltageAssessment {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return {
      status: 'empty',
      label: 'Awaiting reading',
      detail: 'Healthy resting 12V battery reads ~12.4V–12.7V with ignition off.',
      numericValue: null,
    };
  }

  const parsed = Number(trimmed);
  if (Number.isNaN(parsed) || parsed < 6 || parsed > 18) {
    return {
      status: 'invalid',
      label: 'Out of 12V scale',
      detail: 'Enter a valid 12V battery reading between 6.0V and 18.0V.',
      numericValue: null,
    };
  }

  if (parsed < 12.0) {
    return {
      status: 'critical_low',
      label: 'Discharged — flag dealer',
      detail: 'Below 12.0V indicates deep discharge or sulfation; log defect & load-test before delivery.',
      numericValue: parsed,
    };
  }

  if (parsed < 12.4) {
    return {
      status: 'low',
      label: 'Below ideal resting',
      detail: 'Between 12.0V and 12.39V suggests yard sit-time drain; recommend trickle recharge.',
      numericValue: parsed,
    };
  }

  if (parsed <= 12.79) {
    return {
      status: 'healthy',
      label: 'Healthy resting voltage',
      detail: 'Within optimal 12.4V–12.7V resting band for a fresh delivery battery.',
      numericValue: parsed,
    };
  }

  return {
    status: 'high',
    label: 'Elevated / surface charge',
    detail: 'Above 12.8V may indicate recent charger removal, DC-DC active (EV), or ignition on.',
    numericValue: parsed,
  };
}

const REQUIRED_VEHICLE_FIELD_LABELS: Array<{
  key: keyof Omit<VehicleIntakeData, 'powertrain' | 'pdiId' | 'customerId'>;
  label: string;
}> = [
  { key: 'customerName', label: 'Customer Name' },
  { key: 'customerEmail', label: 'Customer Email ID' },
  { key: 'whatsappNumber', label: 'WhatsApp / Phone Number' },
  { key: 'inspectionLocation', label: 'Inspection Location / Dealership' },
  { key: 'make', label: 'Make' },
  { key: 'model', label: 'Model' },
  { key: 'variant', label: 'Variant' },
  { key: 'color', label: 'Color' },
  { key: 'odometerKm', label: 'Odometer (km)' },
  { key: 'vinNumber', label: 'VIN / Chassis Number' },
];

export function validateStep1(state: Step1IntakeState): Step1ValidationSummary {
  const missingRequirements: MissingRequirement[] = [];
  let vehicleFieldsCompleted = 0;

  for (const field of REQUIRED_VEHICLE_FIELD_LABELS) {
    const raw = (state.vehicle[field.key] ?? '').trim();
    const isValid =
      field.key === 'odometerKm'
        ? raw !== '' && !Number.isNaN(Number(raw)) && Number(raw) >= 0
        : field.key === 'vinNumber'
          ? raw.length >= 6
          : field.key === 'customerEmail'
            ? raw.includes('@') && raw.includes('.')
            : raw.length > 0;

    if (isValid) {
      vehicleFieldsCompleted += 1;
    } else {
      missingRequirements.push({
        id: `vehicle-${field.key}`,
        label: field.key === 'vinNumber' && raw.length > 0 ? 'VIN / Chassis Number (min 6 chars)' : field.label,
        section: 'vehicle',
      });
    }
  }

  const hasPhoto = Boolean(state.vinPhoto?.localPath && state.vinPhoto?.previewUrl);
  if (!hasPhoto) {
    missingRequirements.push({
      id: 'vin-photo',
      label: 'VIN / Odometer photo capture',
      section: 'photo',
    });
  }

  const toolsTotal = TOOL_CHECKLIST_ITEMS.length;
  const toolsCompleted = TOOL_CHECKLIST_ITEMS.filter((item) => state.tools[item.id]).length;
  if (toolsCompleted < toolsTotal) {
    const remainingTools = toolsTotal - toolsCompleted;
    missingRequirements.push({
      id: 'tools-check',
      label: `${remainingTools} tool readiness ${remainingTools === 1 ? 'check' : 'checks'}`,
      section: 'tools',
    });
  }

  const voltageAssessment = assessBaselineVoltage(state.baselineVoltageV);
  const hasValidVoltage =
    voltageAssessment.numericValue !== null &&
    voltageAssessment.status !== 'empty' &&
    voltageAssessment.status !== 'invalid';

  if (!hasValidVoltage) {
    missingRequirements.push({
      id: 'baseline-voltage',
      label: 'Baseline 12V resting voltage',
      section: 'voltage',
    });
  }

  return {
    isReady: missingRequirements.length === 0,
    vehicleFieldsCompleted,
    vehicleFieldsTotal: REQUIRED_VEHICLE_FIELD_LABELS.length,
    toolsCompleted,
    toolsTotal,
    hasPhoto,
    hasValidVoltage,
    missingRequirements,
    voltageAssessment,
  };
}
