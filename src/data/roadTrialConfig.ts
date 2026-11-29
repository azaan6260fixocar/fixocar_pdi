import {
  AcousticEventLabel,
  DrivingPromptId,
  PowertrainType,
  Step4RoadTrialState,
} from '../types/pdi';

export interface DrivingPromptMeta {
  id: DrivingPromptId;
  title: string;
  cue: string;
}

export const ROAD_TRIAL_PROMPTS: DrivingPromptMeta[] = [
  {
    id: 'straight_acceleration',
    title: 'Straight Acceleration',
    cue: 'Smooth 0–60 km/h pull · check whine & pull',
  },
  {
    id: 'speed_breakers',
    title: 'Speed Breakers / Rough Patch',
    cue: 'Low-speed bumps · listen for clunks & rattles',
  },
  {
    id: 'full_lock_turns',
    title: 'Full-Lock Left/Right Turns',
    cue: 'Slow lock-to-lock · check creak or CV click',
  },
  {
    id: 'braking_test',
    title: 'Braking Test',
    cue: 'Progressive firm stop · listen for squeal/grind',
  },
];

export interface AcousticTagMeta {
  label: AcousticEventLabel;
  shortHint: string;
  markerColorClass: string;
  badgeClasses: string;
}

export const ACOUSTIC_TAG_BUTTONS: AcousticTagMeta[] = [
  {
    label: 'Suspension Clunk / Knock',
    shortHint: 'Strut mount, link rod, or bushing thud',
    markerColorClass: 'bg-red-600',
    badgeClasses: 'bg-red-50 text-red-800 border-red-200',
  },
  {
    label: 'Steering Creak / Play',
    shortHint: 'Column groan, rack knock, or dead-spot',
    markerColorClass: 'bg-amber-600',
    badgeClasses: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    label: 'Brake Squeal / Grind',
    shortHint: 'Pad glaze chirp, rotor scrape, or shudder',
    markerColorClass: 'bg-rose-600',
    badgeClasses: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  {
    label: 'Cabin Rattle',
    shortHint: 'Dash trim buzz, door card, or seat latch',
    markerColorClass: 'bg-blue-700',
    badgeClasses: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  {
    label: 'Motor / Gear / Engine Whine',
    shortHint: 'Inverter pitch, AMT shift whine, or belt hum',
    markerColorClass: 'bg-slate-800',
    badgeClasses: 'bg-slate-100 text-slate-800 border-slate-300',
  },
];

export function getAcousticTagMeta(label: AcousticEventLabel): AcousticTagMeta {
  return (
    ACOUSTIC_TAG_BUTTONS.find((item) => item.label === label) ??
    ACOUSTIC_TAG_BUTTONS[0]
  );
}

export function formatRoadTimestamp(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe - Math.floor(safe)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function createInitialStep4State(): Step4RoadTrialState {
  return {
    prompts: {
      straight_acceleration: false,
      speed_breakers: false,
      full_lock_turns: false,
      braking_test: false,
    },
    durationSeconds: 0,
    waveformBars: [],
    events: [],
    audioFilePath: null,
  };
}

export function createSampleStep4State(
  powertrain: PowertrainType
): Step4RoadTrialState {
  // 48-bar realistic amplitude profile peaking around speed breaker and braking zones
  const waveformBars = [
    18, 22, 26, 30, 38, 45, 52, 58, 64, 54, 42, 36,
    31, 48, 72, 86, 62, 40, 34, 78, 92, 68, 44, 38,
    32, 29, 36, 48, 55, 62, 50, 39, 35, 31, 44, 58,
    66, 74, 82, 60, 46, 38, 30, 26, 22, 18, 16, 14,
  ];

  return {
    prompts: {
      straight_acceleration: true,
      speed_breakers: true,
      full_lock_turns: true,
      braking_test: true,
    },
    durationSeconds: 68.4,
    waveformBars,
    audioFilePath: `/storage/emulated/0/Music/BayCheckPDI/ROAD_TRIAL_${powertrain}_20261129_1218.m4a`,
    events: [
      {
        id: 'evt-sample-1',
        timestampSeconds: 12.4,
        label: 'Motor / Gear / Engine Whine',
        note:
          powertrain === 'EV'
            ? 'Faint inverter harmonic under 45 km/h pull — within normal EV baseline.'
            : powertrain === 'AMT'
              ? 'Brief actuator whir on 1st-to-2nd shift under moderate throttle.'
              : 'Normal induction tone under 3,200 RPM pull; no belt chirp.',
      },
      {
        id: 'evt-sample-2',
        timestampSeconds: 26.8,
        label: 'Suspension Clunk / Knock',
        note: 'Light dull thud from front-left over sharp concrete speed breaker at 18 km/h.',
      },
      {
        id: 'evt-sample-3',
        timestampSeconds: 41.2,
        label: 'Cabin Rattle',
        note: 'Intermittent buzz near passenger A-pillar trim on coarse asphalt patch.',
      },
      {
        id: 'evt-sample-4',
        timestampSeconds: 57.5,
        label: 'Brake Squeal / Grind',
        note: 'Slight surface rust light chirp on first firm stop; cleared on second stop.',
      },
    ],
  };
}
