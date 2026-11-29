import {
  DefectSeverity,
  DefectType,
  PanelDefinition,
  PanelGroupId,
  PanelInspectionRecord,
  PanelStatus,
  PowertrainType,
  Step2PanelsState,
} from '../types/pdi';
import { SAMPLE_IMAGE_PATHS } from './pdiConfig';

export const PANEL_SAMPLE_IMAGES = {
  front: '/src/assets/images/panel_front_angle_1795938480769.jpg',
  side: '/src/assets/images/panel_side_doors_1795938481718.jpg',
  rear: '/src/assets/images/panel_rear_quarter_1795938481719.jpg',
  underbody: '/src/assets/images/panel_underbody_ev_1795938482678.jpg',
  cockpit_ice: SAMPLE_IMAGE_PATHS.ice,
  cockpit_ev: SAMPLE_IMAGE_PATHS.ev,
} as const;

export interface PanelGroupMeta {
  id: PanelGroupId;
  label: string;
  evLabel?: string;
  amtLabel?: string;
}

export const PANEL_GROUPS: PanelGroupMeta[] = [
  { id: 'front', label: 'Front' },
  { id: 'left_side', label: 'Left Side' },
  { id: 'rear', label: 'Rear' },
  { id: 'right_side', label: 'Right Side' },
  { id: 'roof_interior', label: 'Roof & Interior' },
  {
    id: 'powertrain_underbody',
    label: 'Powertrain / Underbody',
    evLabel: 'EV Powertrain / Underbody',
    amtLabel: 'ICE & AMT / Underbody',
  },
];

export const DEFECT_TYPES: DefectType[] = [
  'Dent',
  'Scratch',
  'Paint Blemish / Repaint',
  'Chip / Crack',
  'Panel Gap',
  'Underbody / Battery Scrape',
];

export const DEFECT_SEVERITIES: DefectSeverity[] = ['Minor', 'Moderate', 'Major'];

export const TWENTY_TWO_PANELS: PanelDefinition[] = [
  // 1. FRONT (4)
  {
    id: 'front-bumper',
    order: 1,
    group: 'front',
    defaultLabel: 'Front Bumper & Grille',
    framingGuidance:
      'Shoot from a 45° front corner at knee height to reveal lower lip transit scrapes, grille clips, and radar/PDC sensor alignment.',
    sampleImageKey: 'front',
  },
  {
    id: 'hood-bonnet',
    order: 2,
    group: 'front',
    defaultLabel: 'Bonnet / Hood Panel',
    framingGuidance:
      'Capture at a 45° raking angle across the hood surface to spot subtle reflection waves, paint orange-peel, and fender shut-line gaps.',
    sampleImageKey: 'front',
  },
  {
    id: 'front-windshield',
    order: 3,
    group: 'front',
    defaultLabel: 'Front Windshield & A-Pillars',
    framingGuidance:
      'Frame obliquely against overhead bay lights to inspect for cracks, scratches, stone chips, wiper arc haze, and A-pillar rubber molding.',
    quickTags: ['Crack', 'Scratches', 'Stone Chip', 'Wiper Haze'],
    sampleImageKey: 'front',
  },
  {
    id: 'headlamps-front-trim',
    order: 4,
    group: 'front',
    defaultLabel: 'Headlamps, DRLs & Front Trim',
    framingGuidance:
      'Close-up 45° frame checking for faded lens, cracks, condensation, scratches, and bumper-to-lamp gap symmetry.',
    quickTags: ['Faded Lens', 'Cracked', 'Condensation', 'Scratched', 'Alignment Issue'],
    sampleImageKey: 'front',
  },

  // 2. LEFT SIDE (4)
  {
    id: 'left-front-fender',
    order: 5,
    group: 'left_side',
    defaultLabel: 'Left Front Fender & Wheel',
    framingGuidance:
      '45° oblique angle covering fender arch, paint reflection, alloy rim face, and tyre DOT date sidewall.',
    sampleImageKey: 'side',
  },
  {
    id: 'left-front-door',
    order: 6,
    group: 'left_side',
    defaultLabel: 'Left Front Door & Mirror',
    framingGuidance:
      'Look down the left flank at a 45° raking angle to verify sheet-metal flatness, door shut-line alignment, handle finish, and wing mirror cap.',
    sampleImageKey: 'side',
  },
  {
    id: 'left-rear-door',
    order: 7,
    group: 'left_side',
    defaultLabel: 'Left Rear Door & Rocker Sill',
    framingGuidance:
      '45° low-to-mid reflection sweep covering door edge paint, B-pillar gloss trim, and lower rocker sill for loading scuffs.',
    sampleImageKey: 'side',
  },
  {
    id: 'left-rear-quarter',
    order: 8,
    group: 'left_side',
    defaultLabel: 'Left Rear Quarter & Fuel Flap',
    evLabel: 'Left Rear Quarter & Charge Port Flap',
    framingGuidance:
      '45° rear-left angle checking quarter panel crease reflection, wheel arch trim, rear alloy face, and filler flap flushness.',
    evFramingGuidance:
      '45° rear-left angle checking quarter panel crease reflection, wheel arch trim, rear alloy face, and EV charge flap flushness.',
    sampleImageKey: 'side',
  },

  // 3. REAR (4)
  {
    id: 'rear-bumper',
    order: 9,
    group: 'rear',
    defaultLabel: 'Rear Bumper & Diffuser',
    framingGuidance:
      '45° rear corner view checking loading sill clearcoat, diffuser fasteners, parking sensors, and exhaust/diffuser trim.',
    sampleImageKey: 'rear',
  },
  {
    id: 'tailgate-boot',
    order: 10,
    group: 'rear',
    defaultLabel: 'Tailgate / Boot Lid & Glass',
    framingGuidance:
      'Step back 2m at a slight 45° angle to inspect tailgate-to-quarter gaps, roof spoiler fitment, and rear glass tint/defogger lines.',
    sampleImageKey: 'rear',
  },
  {
    id: 'taillamps-badging',
    order: 11,
    group: 'rear',
    defaultLabel: 'Tail Lamps & Rear Badging',
    framingGuidance:
      'Close oblique sweep across tail lamp clusters, reversing camera lens, and brand emblems for alignment or condensation.',
    sampleImageKey: 'rear',
  },
  {
    id: 'boot-subfloor',
    order: 12,
    group: 'rear',
    defaultLabel: 'Dicky / Boot Bay, Stepney, Tools & Jack',
    evLabel: 'Dicky / Boot Bay, Portable EVSE & Repair Kit',
    framingGuidance:
      'Check Dicky / boot floor for stepney / spare tyre (or tyre repair kit if stepney is absent), tool kit, wheel spanner, jack, jack spanner, and towing hook.',
    evFramingGuidance:
      'Check Dicky / boot floor for portable EV charging cable, tyre mobility repair kit, wheel spanner, tow eye, and cargo trim finish.',
    quickTags: ['Stepney / Spare Tyre', 'Tool Kit', 'Wheel Spanner', 'Jack & Spanner', 'Towing Hook', 'Tyre Repair Kit'],
    sampleImageKey: 'rear',
  },

  // 4. RIGHT SIDE (4)
  {
    id: 'right-rear-quarter',
    order: 13,
    group: 'right_side',
    defaultLabel: 'Right Rear Quarter & Wheel',
    framingGuidance:
      '45° rear-right angle checking C-pillar trim, quarter panel paint continuity, wheel arch cladding, and rear-right alloy face.',
    sampleImageKey: 'rear',
  },
  {
    id: 'right-rear-door',
    order: 14,
    group: 'right_side',
    defaultLabel: 'Right Rear Door & Rocker Sill',
    framingGuidance:
      '45° raking reflection angle down the right side to check door alignment, gloss pillar trim, and lower sill clearcoat.',
    sampleImageKey: 'side',
  },
  {
    id: 'right-front-door',
    order: 15,
    group: 'right_side',
    defaultLabel: 'Right Front Door & Mirror',
    framingGuidance:
      '45° oblique sweep inspecting front-right door gap to fender, wing mirror housing, turn indicator lens, and handle recess.',
    sampleImageKey: 'side',
  },
  {
    id: 'right-front-fender',
    order: 16,
    group: 'right_side',
    defaultLabel: 'Right Front Fender & Wheel',
    framingGuidance:
      '45° front-right corner frame checking fender-to-bumper seam, wheel arch liner fasteners, and front-right alloy rim.',
    sampleImageKey: 'front',
  },

  // 5. ROOF & INTERIOR (3)
  {
    id: 'roof-sunroof',
    order: 17,
    group: 'roof_interior',
    defaultLabel: 'Roof Panel, Rails & Sunroof',
    framingGuidance:
      'High-angle oblique sweep across roof clearcoat, shark-fin antenna seal, roof rails, and sunroof glass flushness.',
    sampleImageKey: 'side',
  },
  {
    id: 'cockpit-front-cabin',
    order: 18,
    group: 'roof_interior',
    defaultLabel: 'Dashboard, Screens & Front Seats',
    framingGuidance:
      'Open-door cabin frame checking instrument cluster, infotainment bezel, steering leather, center console trim, and front bolsters.',
    sampleImageKey: 'cockpit_ev',
  },
  {
    id: 'rear-cabin-headliner',
    order: 19,
    group: 'roof_interior',
    defaultLabel: 'Rear Bench, Door Cards & Headliner',
    framingGuidance:
      'Cross-cabin daylight view checking rear upholstery stitching, ISOFIX covers, scuff plates, rear AC vents, and clean headliner.',
    sampleImageKey: 'cockpit_ice',
  },

  // 6. POWERTRAIN / UNDERBODY (3 — EV vs ICE / AMT adapted)
  {
    id: 'powertrain-bay',
    order: 20,
    group: 'powertrain_underbody',
    defaultLabel: 'Bonnet / Engine Bay & Accident/Repair Check',
    evLabel: 'Front Motor Bay, Frunk & Accident/Repair Check',
    amtLabel: 'Engine Bay, AMT Actuator & Accident Check',
    framingGuidance:
      'Inspect engine / powertrain compartment for any damage caused due to accident or accidental repair: check chassis apron spot welds, radiator support core member, bolt tool marks, and respray signs.',
    evFramingGuidance:
      'Inspect front motor bay and frunk for any damage caused due to accident or accidental repair: check structural aprons, core support, orange HV looms, and bolt tool marks.',
    quickTags: ['Chassis Apron Welds', 'Radiator Support', 'Bolt Tool Marks', 'Respray / Impact Damage'],
    sampleImageKey: 'underbody',
  },
  {
    id: 'underbody-shield',
    order: 21,
    group: 'powertrain_underbody',
    defaultLabel: 'Underbody Sump, Shields & Exhaust',
    evLabel: 'Underbody HV Battery Skid Plate',
    amtLabel: 'Underbody Gearbox, Sump & Exhaust',
    framingGuidance:
      'Low-angle underbody sweep checking oil sump pan, under-engine splash guard, exhaust hangers, and lower control arm boots.',
    evFramingGuidance:
      'Low-angle underbody sweep across the HV battery skid plate, tray perimeter bolts, and jack-point rails for transport scrapes.',
    amtFramingGuidance:
      'Low-angle underbody sweep checking AMT transmission casing, clutch actuator area for weeping, sump pan, and exhaust mounts.',
    sampleImageKey: 'underbody',
  },
  {
    id: 'powertrain-service-interface',
    order: 22,
    group: 'powertrain_underbody',
    defaultLabel: 'Fuel System, Exhaust Tip & 12V Tray',
    evLabel: 'Charging Port Pins, Latch & Thermal Loop',
    amtLabel: 'AMT Creep / Clutch Seal & 12V Tray',
    framingGuidance:
      'Close-up verification of fuel cap tether, 12V battery hold-down bracket, terminal covers, and rear exhaust tip alignment.',
    evFramingGuidance:
      'Close-up of AC/DC charge port pins, locking pin engagement, weather gasket seal, and front thermal grille shutters.',
    amtFramingGuidance:
      'Close-up of AMT actuator dust boot/seals, 12V battery clamp tightness (critical for TCU), and fuel filler cap seal.',
    sampleImageKey: 'underbody',
  },
];

export function getPanelLabel(
  panel: PanelDefinition,
  powertrain: PowertrainType
): string {
  if (powertrain === 'EV' && panel.evLabel) return panel.evLabel;
  if (powertrain === 'AMT' && panel.amtLabel) return panel.amtLabel;
  return panel.defaultLabel;
}

export function getPanelFramingGuidance(
  panel: PanelDefinition,
  powertrain: PowertrainType
): string {
  if (powertrain === 'EV' && panel.evFramingGuidance) {
    return panel.evFramingGuidance;
  }
  if (powertrain === 'AMT' && panel.amtFramingGuidance) {
    return panel.amtFramingGuidance;
  }
  return panel.framingGuidance;
}

export function getGroupLabel(
  group: PanelGroupMeta,
  powertrain: PowertrainType
): string {
  if (powertrain === 'EV' && group.evLabel) return group.evLabel;
  if (powertrain === 'AMT' && group.amtLabel) return group.amtLabel;
  return group.label;
}

export function getSampleImageForPanel(
  panel: PanelDefinition,
  powertrain: PowertrainType
): string {
  if (panel.id === 'cockpit-front-cabin') {
    return powertrain === 'EV'
      ? PANEL_SAMPLE_IMAGES.cockpit_ev
      : PANEL_SAMPLE_IMAGES.cockpit_ice;
  }
  return PANEL_SAMPLE_IMAGES[panel.sampleImageKey];
}

export function createInitialPanelsState(): Step2PanelsState {
  const initial: Step2PanelsState = {};
  for (const panel of TWENTY_TWO_PANELS) {
    initial[panel.id] = {
      panelId: panel.id,
      markedClean: false,
      photos: [],
      videos: [],
      imperfections: [],
    };
  }
  return initial;
}

export function getPanelStatus(record: PanelInspectionRecord | undefined): PanelStatus {
  if (!record) return 'Pending';
  if (record.imperfections.length > 0) return 'Flagged';
  if (record.markedClean) return 'Clean';
  return 'Pending';
}

export function createSampleStep2State(powertrain: PowertrainType): Step2PanelsState {
  const state = createInitialPanelsState();

  // Panel 1: Front Bumper — Flagged with 2 normalized pins + 1 photo + 1 walk-around video
  state['front-bumper'] = {
    panelId: 'front-bumper',
    markedClean: false,
    photos: [
      {
        id: 'photo-front-bumper-1',
        localPath: '/storage/emulated/0/DCIM/BayCheckPDI/P01_FRONT_BUMPER_1051.jpg',
        fileName: 'P01_FRONT_BUMPER_1051.jpg',
        previewUrl: PANEL_SAMPLE_IMAGES.front,
        capturedAt: '10:51 AM',
        source: 'camera_capture',
      },
    ],
    videos: [
      {
        id: 'vid-front-bumper-1',
        localPath: '/storage/emulated/0/DCIM/BayCheckPDI/P01_FRONT_WALKAROUND_7S.mp4',
        fileName: 'P01_FRONT_WALKAROUND_7S.mp4',
        durationSec: 7,
        capturedAt: '10:52 AM',
        posterUrl: PANEL_SAMPLE_IMAGES.front,
      },
    ],
    imperfections: [
      {
        id: 'pin-fb-1',
        photoId: 'photo-front-bumper-1',
        pinNumber: 1,
        nx: 0.448,
        ny: 0.362,
        defectType: 'Panel Gap',
        severity: 'Minor',
        note: 'Hood-to-headlamp seam slightly wider (~1.5 mm) on left edge compared to right.',
        createdAt: '10:52 AM',
      },
      {
        id: 'pin-fb-2',
        photoId: 'photo-front-bumper-1',
        pinNumber: 2,
        nx: 0.342,
        ny: 0.785,
        defectType: 'Scratch',
        severity: 'Moderate',
        note: 'Light transporter tie-down scuff along gloss black lower valance.',
        createdAt: '10:53 AM',
      },
    ],
  };

  // Panel 2: Hood — Clean with photo
  state['hood-bonnet'] = {
    panelId: 'hood-bonnet',
    markedClean: true,
    photos: [
      {
        id: 'photo-hood-1',
        localPath: '/storage/emulated/0/DCIM/BayCheckPDI/P02_HOOD_1054.jpg',
        fileName: 'P02_HOOD_1054.jpg',
        previewUrl: PANEL_SAMPLE_IMAGES.front,
        capturedAt: '10:54 AM',
        source: 'camera_capture',
      },
    ],
    videos: [],
    imperfections: [],
  };

  // Panel 6: Left Front Door — Flagged with 1 pin + photo
  state['left-front-door'] = {
    panelId: 'left-front-door',
    markedClean: false,
    photos: [
      {
        id: 'photo-lfd-1',
        localPath: '/storage/emulated/0/DCIM/BayCheckPDI/P06_LEFT_FRONT_DOOR_1058.jpg',
        fileName: 'P06_LEFT_FRONT_DOOR_1058.jpg',
        previewUrl: PANEL_SAMPLE_IMAGES.side,
        capturedAt: '10:58 AM',
        source: 'camera_capture',
      },
    ],
    videos: [
      {
        id: 'vid-lfd-1',
        localPath: '/storage/emulated/0/DCIM/BayCheckPDI/P06_LEFT_FLANK_8S.mp4',
        fileName: 'P06_LEFT_FLANK_8S.mp4',
        durationSec: 8,
        capturedAt: '10:59 AM',
        posterUrl: PANEL_SAMPLE_IMAGES.side,
      },
    ],
    imperfections: [
      {
        id: 'pin-lfd-1',
        photoId: 'photo-lfd-1',
        pinNumber: 1,
        nx: 0.564,
        ny: 0.512,
        defectType: 'Paint Blemish / Repaint',
        severity: 'Minor',
        note: 'Tiny dust nib under clearcoat below door handle; thickness reads 118 µm (OEM).',
        createdAt: '10:59 AM',
      },
    ],
  };

  // Panel 9 & 10: Rear Bumper & Tailgate — Clean
  state['rear-bumper'] = {
    panelId: 'rear-bumper',
    markedClean: true,
    photos: [
      {
        id: 'photo-rb-1',
        localPath: '/storage/emulated/0/DCIM/BayCheckPDI/P09_REAR_BUMPER_1103.jpg',
        fileName: 'P09_REAR_BUMPER_1103.jpg',
        previewUrl: PANEL_SAMPLE_IMAGES.rear,
        capturedAt: '11:03 AM',
        source: 'camera_capture',
      },
    ],
    videos: [],
    imperfections: [],
  };

  state['tailgate-boot'] = {
    panelId: 'tailgate-boot',
    markedClean: true,
    photos: [
      {
        id: 'photo-tg-1',
        localPath: '/storage/emulated/0/DCIM/BayCheckPDI/P10_TAILGATE_1105.jpg',
        fileName: 'P10_TAILGATE_1105.jpg',
        previewUrl: PANEL_SAMPLE_IMAGES.rear,
        capturedAt: '11:05 AM',
        source: 'camera_capture',
      },
    ],
    videos: [],
    imperfections: [],
  };

  // Panel 21: Underbody HV Battery Skid Plate / Sump — Flagged on EV or Clean on ICE
  state['underbody-shield'] = {
    panelId: 'underbody-shield',
    markedClean: powertrain !== 'EV',
    photos: [
      {
        id: 'photo-ub-1',
        localPath: '/storage/emulated/0/DCIM/BayCheckPDI/P21_UNDERBODY_1111.jpg',
        fileName: 'P21_UNDERBODY_1111.jpg',
        previewUrl: PANEL_SAMPLE_IMAGES.underbody,
        capturedAt: '11:11 AM',
        source: 'camera_capture',
      },
    ],
    videos: [
      {
        id: 'vid-ub-1',
        localPath: '/storage/emulated/0/DCIM/BayCheckPDI/P21_UNDERBODY_SWEEP_6S.mp4',
        fileName: 'P21_UNDERBODY_SWEEP_6S.mp4',
        durationSec: 6,
        capturedAt: '11:12 AM',
        posterUrl: PANEL_SAMPLE_IMAGES.underbody,
      },
    ],
    imperfections:
      powertrain === 'EV'
        ? [
            {
              id: 'pin-ub-1',
              photoId: 'photo-ub-1',
              pinNumber: 1,
              nx: 0.585,
              ny: 0.545,
              defectType: 'Underbody / Battery Scrape',
              severity: 'Minor',
              note: 'Superficial ramp rub mark on aluminum HV skid plate edge; fasteners intact.',
              createdAt: '11:12 AM',
            },
          ]
        : [],
  };

  return state;
}
