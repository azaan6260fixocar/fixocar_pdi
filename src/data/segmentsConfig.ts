import {
  ExteriorSideId,
  InspectionSegmentsState,
  PowertrainType,
} from '../types/pdi';
import { PANEL_SAMPLE_IMAGES } from './panelsConfig';

export interface ExteriorSideMeta {
  id: ExteriorSideId;
  label: string;
  shortLabel: string;
  guidance: string;
  sampleUrl: string;
}

export const EXTERIOR_SIDES: ExteriorSideMeta[] = [
  {
    id: 'left',
    label: 'Left Side Photo',
    shortLabel: 'Left Side',
    guidance:
      'Full left profile checking fender-to-door-to-quarter paint tone continuity.',
    sampleUrl: PANEL_SAMPLE_IMAGES.side,
  },
  {
    id: 'right',
    label: 'Right Side Photo',
    shortLabel: 'Right Side',
    guidance:
      'Full right profile under even daylight to spot shade or metallic flake shift.',
    sampleUrl: PANEL_SAMPLE_IMAGES.side,
  },
  {
    id: 'front',
    label: 'Front Photo',
    shortLabel: 'Front',
    guidance:
      'Dead-center front elevation comparing bumper-to-bonnet and fender paint match.',
    sampleUrl: PANEL_SAMPLE_IMAGES.front,
  },
  {
    id: 'rear',
    label: 'Rear Photo',
    shortLabel: 'Rear',
    guidance:
      'Full rear view comparing bumper, tailgate, and left/right quarter panel tones.',
    sampleUrl: PANEL_SAMPLE_IMAGES.rear,
  },
];

// Maps Step 2 panel IDs to Step 3 Metal Body Paint Gauge IDs for inline micron logging
export const PANEL_TO_PAINT_ID: Record<string, string> = {
  'hood-bonnet': 'bonnet',
  'roof-sunroof': 'roof',
  'left-front-fender': 'fl-fender',
  'right-front-fender': 'fr-fender',
  'left-front-door': 'fl-door',
  'right-front-door': 'fr-door',
  'left-rear-door': 'rl-door',
  'right-rear-door': 'rr-door',
  'left-rear-quarter': 'l-quarter',
  'right-rear-quarter': 'r-quarter',
  'tailgate-boot': 'boot',
};

export interface ElectricalCheckDefinition {
  id: string;
  group:
    | 'Exterior Lights & Horn'
    | 'ORVMs (Left & Right)'
    | 'Sensors, Infotainment & Starting'
    | 'Steering & Power Windows'
    | 'Central Locking & Openers';
  label: string;
  evLabel?: string;
  detail: string;
  evDetail?: string;
  supportsDirections?: boolean;
}

export const ELECTRICAL_CHECK_GROUPS: ElectricalCheckDefinition['group'][] = [
  'Exterior Lights & Horn',
  'ORVMs (Left & Right)',
  'Sensors, Infotainment & Starting',
  'Steering & Power Windows',
  'Central Locking & Openers',
];

export const ELECTRICAL_CHECK_ITEMS: ElectricalCheckDefinition[] = [
  // Exterior Lights & Horn
  {
    id: 'headlamp_left',
    group: 'Exterior Lights & Horn',
    label: 'Left Headlight (Low / High Beam & DRL)',
    detail: 'Verify left low beam cutoff, high beam flash, DRL illumination, and lens condition.',
  },
  {
    id: 'headlamp_right',
    group: 'Exterior Lights & Horn',
    label: 'Right Headlight (Low / High Beam & DRL)',
    detail: 'Verify right low beam cutoff, high beam flash, DRL illumination, and lens condition.',
  },
  {
    id: 'fog_lamp_left',
    group: 'Exterior Lights & Horn',
    label: 'Left Fog Lamp (Front)',
    detail: 'Confirm left front fog lamp and cornering light operation if equipped.',
  },
  {
    id: 'fog_lamp_right',
    group: 'Exterior Lights & Horn',
    label: 'Right Fog Lamp (Front)',
    detail: 'Confirm right front fog lamp and cornering light operation if equipped.',
  },
  {
    id: 'tail_lamp_left',
    group: 'Exterior Lights & Horn',
    label: 'Left Tail Lamp, Brake & Reverse Lamp',
    detail: 'Check left tail illumination, high-mount stop lamp sharing, brake light, and reverse lamp.',
  },
  {
    id: 'tail_lamp_right',
    group: 'Exterior Lights & Horn',
    label: 'Right Tail Lamp, Brake & Reverse Lamp',
    detail: 'Check right tail illumination, high-mount stop lamp sharing, brake light, and reverse lamp.',
  },
  {
    id: 'turn_signals_hazards',
    group: 'Exterior Lights & Horn',
    label: 'Turn Signals / Indicators & Hazard Lights',
    detail:
      'Check front, fender/ORVM repeater, rear indicators, and 4-way hazard flashers.',
  },
  {
    id: 'horn',
    group: 'Exterior Lights & Horn',
    label: 'Horn (Low & High Tone)',
    detail: 'Press across horn pad edges to confirm crisp dual-tone output.',
  },

  // ORVMs
  {
    id: 'orvm_left_fold',
    group: 'ORVMs (Left & Right)',
    label: 'Left ORVM Folding / Unfolding',
    detail: 'Check smooth motor fold/unfold from cabin switch and auto-lock.',
  },
  {
    id: 'orvm_right_fold',
    group: 'ORVMs (Left & Right)',
    label: 'Right ORVM Folding / Unfolding',
    detail: 'Verify fold speed matches left ORVM without clicking or stall.',
  },
  {
    id: 'orvm_left_adjust',
    group: 'ORVMs (Left & Right)',
    label: 'Left ORVM Mirror Adjust (Up / Down / Left / Right)',
    detail: 'Test all 4 directional axes from driver mirror joystick.',
    supportsDirections: true,
  },
  {
    id: 'orvm_right_adjust',
    group: 'ORVMs (Left & Right)',
    label: 'Right ORVM Mirror Adjust (Up / Down / Left / Right)',
    detail: 'Test all 4 directional axes from driver mirror joystick.',
    supportsDirections: true,
  },

  // Sensors, Infotainment & Starting
  {
    id: 'reverse_parking_sensors',
    group: 'Sensors, Infotainment & Starting',
    label: 'Reverse Parking Sensors & Camera',
    detail:
      'Verify rear PDC audible alert zones, camera clarity, and dynamic guidelines.',
  },
  {
    id: 'infotainment_system',
    group: 'Sensors, Infotainment & Starting',
    label: 'Infotainment System & Speakers',
    detail:
      'Check touchscreen latency, Bluetooth/CarPlay/Android Auto, USB ports, and speaker balance.',
  },
  {
    id: 'vehicle_starting',
    group: 'Sensors, Infotainment & Starting',
    label: 'Vehicle Starting / Ignition Crank',
    evLabel: 'EV Power-On & Ready State',
    detail:
      'Confirm crisp starter cranking with zero dashboard check-engine warnings.',
    evDetail:
      'Confirm instant EV READY state, HV contactor click, and zero HV isolation warnings.',
  },

  // Steering & Power Windows
  {
    id: 'steering_function',
    group: 'Steering & Power Windows',
    label: 'Steering Feel, Centering & Lock',
    detail:
      'Verify lock-to-lock smoothness, tilt/telescopic clamp, and steering lock.',
  },
  {
    id: 'steering_control_buttons',
    group: 'Steering & Power Windows',
    label: 'Steering Mounted Control Buttons',
    detail:
      'Test volume, track, voice/call, MID scroll, and cruise / regen paddle controls.',
  },
  {
    id: 'power_windows_master',
    group: 'Steering & Power Windows',
    label: 'Power Windows — Master Driver Switch',
    detail:
      'Operate all 4 windows, auto up/down anti-pinch, and child window lock.',
  },
  {
    id: 'power_windows_local',
    group: 'Steering & Power Windows',
    label: 'Power Windows — Local Door Switches',
    detail:
      'Verify each passenger door switch raises and lowers smoothly without glass rattle.',
  },

  // Central Locking & Openers
  {
    id: 'central_lock_remote',
    group: 'Central Locking & Openers',
    label: 'Central Lock — Remote Key Fob',
    detail:
      'Test Lock, Unlock, smart request sensor, and spare key fob response.',
  },
  {
    id: 'central_lock_manual',
    group: 'Central Locking & Openers',
    label: 'Central Lock — Manual Physical Key',
    detail:
      'Insert physical key blade into driver door cylinder and confirm mechanical lock/unlock.',
  },
  {
    id: 'lid_opener',
    group: 'Central Locking & Openers',
    label: 'Fuel Lid Opener',
    evLabel: 'Charging Flap Opener & Release',
    detail: 'Test interior pull lever / push-release latch and confirm flush closing.',
    evDetail:
      'Test charging flap release, locking pin, and weather-sealed flush closure.',
  },
  {
    id: 'dicky_opener',
    group: 'Central Locking & Openers',
    label: 'Dicky / Boot / Tailgate Opener',
    detail:
      'Test cabin lever, remote key boot release, exterior button, and hydraulic struts.',
  },
  {
    id: 'bonnet_opener',
    group: 'Central Locking & Openers',
    label: 'Bonnet / Hood Opener & Safety Catch',
    evLabel: 'Frunk / Bonnet Opener & Safety Catch',
    detail:
      'Verify interior release pull, secondary safety latch, prop rod/struts, and flush shut.',
  },
];

export interface FluidCheckDefinition {
  id: string;
  label: string;
  evLabel?: string;
  guidance: string;
  evGuidance?: string;
  powertrains: PowertrainType[]; // Explicitly scopes EV vs ICE/AMT!
}

export const FLUID_CHECK_ITEMS: FluidCheckDefinition[] = [
  {
    id: 'engine_oil',
    label: 'Engine Oil Level',
    guidance:
      'Check dipstick between MIN/MAX marks and inspect oil clarity (ICE / AMT only).',
    powertrains: ['ICE', 'AMT'],
  },
  {
    id: 'coolant',
    label: 'Engine Coolant Level',
    evLabel: 'HV Battery & Inverter Coolant Level',
    guidance: 'Verify radiator / expansion reservoir is between MIN and MAX cold.',
    evGuidance:
      'Verify HV battery & power-electronics thermal coolant reservoir is between MIN and MAX.',
    powertrains: ['ICE', 'AMT', 'EV'],
  },
  {
    id: 'fuel_level',
    label: 'Fuel Level',
    evLabel: 'HV Battery State of Charge (SoC %)',
    guidance: 'Note fuel tank level at yard handover.',
    evGuidance:
      'Verify HV battery SoC % (recommended >= 60% at handover) and estimated range readout.',
    powertrains: ['ICE', 'AMT', 'EV'],
  },
  {
    id: 'brake_oil',
    label: 'Brake Oil / Fluid Level',
    guidance: 'Verify DOT3/DOT4 reservoir level at MAX line and clear amber colour.',
    powertrains: ['ICE', 'AMT', 'EV'],
  },
  {
    id: 'steering_oil',
    label: 'Steering Oil Level (if hydraulic)',
    guidance:
      'Check hydraulic power steering reservoir; mark N/A for Electric Power Steering (EPS).',
    powertrains: ['ICE', 'AMT'],
  },
  {
    id: 'clutch_oil',
    label: 'Clutch Oil / AMT Actuator Fluid Level',
    guidance:
      'Check hydraulic clutch or AMT actuator reservoir; mark N/A if cable-operated.',
    powertrains: ['ICE', 'AMT'],
  },
  {
    id: 'wiper_water',
    label: 'Wiper Washer Water Level',
    guidance:
      'Verify windshield washer reservoir level and front/rear spray nozzle aim.',
    powertrains: ['ICE', 'AMT', 'EV'],
  },
];

export interface MechanicalCheckDefinition {
  id: string;
  group:
    | 'Engine, Leaks & NVH'
    | 'EV High-Voltage & Drivetrain'
    | 'Clutch & Gearbox'
    | 'Common Chassis: Suspension, Steering & Brakes';
  label: string;
  detail: string;
  quickTags: string[];
  powertrains: PowertrainType[];
  isMajorOnIssue?: boolean;
}

export const MECHANICAL_CHECK_ITEMS: MechanicalCheckDefinition[] = [
  // --- ICE / AMT ONLY: Combustion Engine & Transmission ---
  {
    id: 'engine_noise',
    group: 'Engine, Leaks & NVH',
    label: 'Engine Abnormal Noise (Cold Start & 2,500 RPM)',
    detail:
      'Listen for belt chirp, tappet tick, injector clatter, or bearing whine.',
    quickTags: ['Quiet / Normal', 'Belt Squeal', 'Tappet / Knock', 'Bearing Whine'],
    powertrains: ['ICE', 'AMT'],
  },
  {
    id: 'engine_missing',
    group: 'Engine, Leaks & NVH',
    label: 'Engine Missing / Misfire / Rough Idle',
    detail:
      'Confirm steady RPM needle without stumble, misfire, or throttle hesitation.',
    quickTags: ['No Misfire', 'Rough Cold Idle', 'Throttle Hesitation'],
    powertrains: ['ICE', 'AMT'],
    isMajorOnIssue: true,
  },
  {
    id: 'clutch_feel',
    group: 'Clutch & Gearbox',
    label: 'Clutch Pedal Feel & Bite Point',
    detail:
      'Check pedal weight, progressive engagement, return spring, and zero judder (mark N/A on AMT/AT).',
    quickTags: ['Light / Normal', 'Hard Pedal', 'Spongy', 'High Bite / Judder', 'N/A (AMT/AT)'],
    powertrains: ['ICE', 'AMT'],
  },
  {
    id: 'gear_shifting',
    group: 'Clutch & Gearbox',
    label: 'Gear Shifting / Transmission Engagement',
    detail:
      'Cycle all forward gears and reverse (or AMT D/N/R creep) checking smoothness and synchro feel.',
    quickTags: ['Crisp / Smooth', 'Notchy 1st/2nd', 'Hard Reverse', 'AMT Shift Jerk'],
    powertrains: ['ICE', 'AMT'],
  },

  // --- EV ONLY: High-Voltage Battery, Charging & Electric Drive ---
  {
    id: 'ev_hv_skid_plate',
    group: 'EV High-Voltage & Drivetrain',
    label: 'Underbody HV Battery Pack & Skid Plate',
    detail:
      'Visual underbody check for transit scrapes, dents, loose fasteners, or punctured tray shielding.',
    quickTags: ['Intact / Clean', 'Minor Scrape', 'Deep Gouge / Dent', 'Loose Fastener'],
    powertrains: ['EV'],
    isMajorOnIssue: true,
  },
  {
    id: 'ev_charging_port_ac_dc',
    group: 'EV High-Voltage & Drivetrain',
    label: 'Charging Port (AC / DC CCS2), Pins & Lock Actuator',
    detail:
      'Inspect charge pins, dust caps, gun lock pin, and test portable AC/DC handshake if available.',
    quickTags: ['Clean & Locks', 'Damaged Cap / Seal', 'Lock Pin Issue', 'Charge Fault'],
    powertrains: ['EV'],
    isMajorOnIssue: true,
  },
  {
    id: 'ev_hv_harness_inverter',
    group: 'EV High-Voltage & Drivetrain',
    label: 'HV Orange Loom Routing & Inverter Bay (Visual Only)',
    detail:
      'Non-intrusive check of orange HV conduit clips, sealing grommets, and dry thermal lines.',
    quickTags: ['Properly Routed', 'Loose Clip', 'Damaged Loom', 'Thermal Line Wet'],
    powertrains: ['EV'],
    isMajorOnIssue: true,
  },
  {
    id: 'ev_motor_noise_regen',
    group: 'EV High-Voltage & Drivetrain',
    label: 'Electric Motor Pull, Drive Selector (D/N/R) & Regen Braking',
    detail:
      'Check silent linear torque delivery, smooth regen level switching, and clean D/N/R shift.',
    quickTags: ['Silent & Smooth', 'High-Pitch Motor Whine', 'Regen Jerk', 'Selector Lag'],
    powertrains: ['EV'],
  },

  // --- COMMON CHASSIS & MECHANICS (EV + ICE + AMT) ---
  {
    id: 'fluid_leaks',
    group: 'Common Chassis: Suspension, Steering & Brakes',
    label: 'Visible Fluid Leaks (Bay & Underbody)',
    detail:
      'Inspect hoses, brake lines, coolant circuit, dampers, and ground beneath car for seepage.',
    quickTags: ['Dry / Clean', 'Coolant Drip', 'Brake Fluid Wetness', 'Oil / Grease Seepage'],
    powertrains: ['ICE', 'AMT', 'EV'],
    isMajorOnIssue: true,
  },
  {
    id: 'engine_vibrations',
    group: 'Common Chassis: Suspension, Steering & Brakes',
    label: 'Cabin & Drivetrain Vibrations (NVH)',
    detail:
      'Check steering wheel, floorboard, seats, and mounts under AC load and low-speed roll.',
    quickTags: ['Smooth', 'Mild Shake', 'Steering Buzz', 'Harsh Mount Vibration'],
    powertrains: ['ICE', 'AMT', 'EV'],
  },
  {
    id: 'suspension_steering_mech',
    group: 'Common Chassis: Suspension, Steering & Brakes',
    label: 'Suspension Struts, Bushings & Steering Rack Play',
    detail:
      'Bounce-test corners, inspect shock seals/boots, wheel arch clearances, and rack play.',
    quickTags: ['Firm & Tight', 'Damper Weep', 'Steering Play / Clunk', 'Uneven Ride Height'],
    powertrains: ['ICE', 'AMT', 'EV'],
    isMajorOnIssue: true,
  },
  {
    id: 'brakes_condition',
    group: 'Common Chassis: Suspension, Steering & Brakes',
    label: 'Brakes Condition (Pedal Bite, Discs & Handbrake / EPB)',
    detail:
      'Verify firm progressive pedal bite, clean disc surfaces, zero scrape, and solid handbrake/EPB hold.',
    quickTags: ['Firm Bite', 'Spongy Pedal', 'Squeal / Scrape', 'Weak Handbrake / EPB'],
    powertrains: ['ICE', 'AMT', 'EV'],
    isMajorOnIssue: true,
  },
];

export function getFluidItemsForPowertrain(
  powertrain: PowertrainType
): FluidCheckDefinition[] {
  return FLUID_CHECK_ITEMS.filter((item) =>
    item.powertrains.includes(powertrain)
  );
}

export function getFluidLabel(
  item: FluidCheckDefinition,
  powertrain: PowertrainType
): string {
  return powertrain === 'EV' && item.evLabel ? item.evLabel : item.label;
}

export function getFluidGuidance(
  item: FluidCheckDefinition,
  powertrain: PowertrainType
): string {
  return powertrain === 'EV' && item.evGuidance
    ? item.evGuidance
    : item.guidance;
}

export function getElectricalLabel(
  item: ElectricalCheckDefinition,
  powertrain: PowertrainType
): string {
  return powertrain === 'EV' && item.evLabel ? item.evLabel : item.label;
}

export function getElectricalDetail(
  item: ElectricalCheckDefinition,
  powertrain: PowertrainType
): string {
  return powertrain === 'EV' && item.evDetail ? item.evDetail : item.detail;
}

export function getMechanicalItemsForPowertrain(
  powertrain: PowertrainType
): MechanicalCheckDefinition[] {
  return MECHANICAL_CHECK_ITEMS.filter((item) =>
    item.powertrains.includes(powertrain)
  );
}

export function getMechanicalGroupsForPowertrain(
  powertrain: PowertrainType
): MechanicalCheckDefinition['group'][] {
  const active = getMechanicalItemsForPowertrain(powertrain);
  const seen = new Set<MechanicalCheckDefinition['group']>();
  const groups: MechanicalCheckDefinition['group'][] = [];
  for (const item of active) {
    if (!seen.has(item.group)) {
      seen.add(item.group);
      groups.push(item.group);
    }
  }
  return groups;
}

export function createInitialSegmentsState(): InspectionSegmentsState {
  const sides = {} as InspectionSegmentsState['sides'];
  for (const side of EXTERIOR_SIDES) {
    sides[side.id] = {
      side: side.id,
      photo: null,
      hasColourMismatch: false,
      mismatchNote: '',
    };
  }

  const electricals: InspectionSegmentsState['electricals'] = {};
  for (const item of ELECTRICAL_CHECK_ITEMS) {
    electricals[item.id] = {
      id: item.id,
      status: 'Pending',
      note: '',
      ...(item.supportsDirections
        ? { directions: { up: true, down: true, left: true, right: true } }
        : {}),
    };
  }

  const fluids: InspectionSegmentsState['fluids'] = {};
  for (const fluid of FLUID_CHECK_ITEMS) {
    fluids[fluid.id] = {
      id: fluid.id,
      level: 'Pending',
      leakNoted: false,
      note: '',
    };
  }

  const mechanical: InspectionSegmentsState['mechanical'] = {};
  for (const item of MECHANICAL_CHECK_ITEMS) {
    mechanical[item.id] = {
      id: item.id,
      status: 'Pending',
      conditionTag: '',
      note: '',
    };
  }

  return { sides, electricals, fluids, mechanical };
}

export function createSampleSegmentsState(
  powertrain: PowertrainType
): InspectionSegmentsState {
  const base = createInitialSegmentsState();
  const isEv = powertrain === 'EV';

  for (const side of EXTERIOR_SIDES) {
    base.sides[side.id] = {
      side: side.id,
      photo: {
        localPath: `/storage/emulated/0/DCIM/BayCheckPDI/OVERVIEW_${side.id.toUpperCase()}_1048.jpg`,
        fileName: `OVERVIEW_${side.id.toUpperCase()}_1048.jpg`,
        previewUrl: side.sampleUrl,
        capturedAt: '10:48 AM',
        source: 'camera_capture',
      },
      hasColourMismatch: side.id === 'front',
      mismatchNote:
        side.id === 'front'
          ? 'Front bumper plastic shows slightly warmer metallic shade against left front fender in direct sunlight.'
          : '',
    };
  }

  for (const item of ELECTRICAL_CHECK_ITEMS) {
    base.electricals[item.id] = {
      id: item.id,
      status: item.id === 'orvm_left_adjust' ? 'Issue' : 'OK',
      note:
        item.id === 'orvm_left_adjust'
          ? 'Left ORVM glass hesitates on downward tilt; actuator needs dealer check.'
          : '',
      ...(item.supportsDirections
        ? {
            directions:
              item.id === 'orvm_left_adjust'
                ? { up: true, down: false, left: true, right: true }
                : { up: true, down: true, left: true, right: true },
          }
        : {}),
    };
  }

  // Fluids tailored strictly to active powertrain
  if (!isEv) {
    base.fluids.engine_oil = {
      id: 'engine_oil',
      level: 'Normal',
      leakNoted: false,
      note: 'Clean amber at MAX dot.',
    };
    base.fluids.steering_oil = {
      id: 'steering_oil',
      level: 'N/A',
      leakNoted: false,
      note: 'Electric Power Steering (EPS).',
    };
    base.fluids.clutch_oil = {
      id: 'clutch_oil',
      level: powertrain === 'ICE' ? 'Normal' : 'N/A',
      leakNoted: false,
      note: powertrain === 'ICE' ? '' : 'AMT actuator sealed.',
    };
  }
  base.fluids.coolant = {
    id: 'coolant',
    level: 'Normal',
    leakNoted: false,
    note: isEv ? 'HV battery & inverter coolant at MAX.' : 'Between MIN/MAX cold.',
  };
  base.fluids.fuel_level = {
    id: 'fuel_level',
    level: 'Low',
    leakNoted: false,
    note: isEv
      ? '34% SoC at yard — request 80% top-up before delivery.'
      : 'Reserve fuel light on at yard.',
  };
  base.fluids.brake_oil = {
    id: 'brake_oil',
    level: 'Normal',
    leakNoted: false,
    note: '',
  };
  base.fluids.wiper_water = {
    id: 'wiper_water',
    level: 'Low',
    leakNoted: false,
    note: 'Reservoir nearly empty; dealer to top up.',
  };

  // Mechanical tailored to active powertrain
  if (isEv) {
    base.mechanical.ev_hv_skid_plate = {
      id: 'ev_hv_skid_plate',
      status: 'OK',
      conditionTag: 'Intact / Clean',
      note: 'No underbody battery scrapes.',
    };
    base.mechanical.ev_charging_port_ac_dc = {
      id: 'ev_charging_port_ac_dc',
      status: 'OK',
      conditionTag: 'Clean & Locks',
      note: 'CCS2 pins and locking actuator verified.',
    };
    base.mechanical.ev_hv_harness_inverter = {
      id: 'ev_hv_harness_inverter',
      status: 'OK',
      conditionTag: 'Properly Routed',
      note: 'All orange HV looms clipped cleanly.',
    };
    base.mechanical.ev_motor_noise_regen = {
      id: 'ev_motor_noise_regen',
      status: 'OK',
      conditionTag: 'Silent & Smooth',
      note: 'Smooth regen transitions across levels 1–3.',
    };
  } else {
    base.mechanical.engine_noise = {
      id: 'engine_noise',
      status: 'OK',
      conditionTag: 'Quiet / Normal',
      note: '',
    };
    base.mechanical.engine_missing = {
      id: 'engine_missing',
      status: 'OK',
      conditionTag: 'No Misfire',
      note: '',
    };
    base.mechanical.clutch_feel = {
      id: 'clutch_feel',
      status: powertrain === 'ICE' ? 'OK' : 'N/A',
      conditionTag: powertrain === 'ICE' ? 'Light / Normal' : 'N/A (AMT/AT)',
      note: '',
    };
    base.mechanical.gear_shifting = {
      id: 'gear_shifting',
      status: 'OK',
      conditionTag: 'Crisp / Smooth',
      note: '',
    };
  }

  // Common chassis items
  base.mechanical.fluid_leaks = {
    id: 'fluid_leaks',
    status: 'OK',
    conditionTag: 'Dry / Clean',
    note: 'Underbody and bay completely dry.',
  };
  base.mechanical.engine_vibrations = {
    id: 'engine_vibrations',
    status: 'OK',
    conditionTag: 'Smooth',
    note: '',
  };
  base.mechanical.suspension_steering_mech = {
    id: 'suspension_steering_mech',
    status: 'OK',
    conditionTag: 'Firm & Tight',
    note: 'Struts dry; zero rack play.',
  };
  base.mechanical.brakes_condition = {
    id: 'brakes_condition',
    status: 'OK',
    conditionTag: 'Firm Bite',
    note: 'Discs clean; parking brake holds firmly.',
  };

  return base;
}

export function isElectricalFlagged(
  rec: InspectionSegmentsState['electricals'][string] | undefined
): boolean {
  if (!rec) return false;
  if (rec.status === 'Issue') return true;
  if (
    rec.directions &&
    (!rec.directions.up ||
      !rec.directions.down ||
      !rec.directions.left ||
      !rec.directions.right)
  ) {
    return true;
  }
  return false;
}

export function isFluidFlagged(
  rec: InspectionSegmentsState['fluids'][string] | undefined
): boolean {
  if (!rec) return false;
  return rec.level === 'Low' || rec.level === 'Abnormal' || rec.leakNoted;
}
