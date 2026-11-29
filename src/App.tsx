import { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  INITIAL_STEP1_STATE,
  SAMPLE_PRESETS,
  validateStep1,
} from './data/pdiConfig';
import {
  createInitialPanelsState,
  createSampleStep2State,
} from './data/panelsConfig';
import {
  createInitialStep3State,
  createSampleStep3State,
} from './data/metersConfig';
import {
  createInitialStep4State,
  createSampleStep4State,
} from './data/roadTrialConfig';
import {
  createInitialSegmentsState,
  createSampleSegmentsState,
  ELECTRICAL_CHECK_ITEMS,
} from './data/segmentsConfig';
import {
  AcousticEvent,
  CheckStatus,
  DefectSeverity,
  DefectType,
  DrivingPromptId,
  ExteriorSideId,
  ExteriorSidePhoto,
  FluidLevelStatus,
  InspectionSegmentsState,
  MissingRequirement,
  ObdDtcEntry,
  OrvmDirections,
  PanelPhotoCapture,
  PanelVideoCapture,
  Step1IntakeState,
  Step2PanelsState,
  Step3MetersState,
  Step4RoadTrialState,
  ToolId,
  TyreConditionReading,
  TyrePositionId,
  VehicleIntakeData,
  VinOdometerPhoto,
} from './types/pdi';
import { ActiveStep, TopBar } from './components/TopBar';
import { VehicleIntakeSection } from './components/VehicleIntakeSection';
import { ToolReadinessSection } from './components/ToolReadinessSection';
import { ReadinessGateCard } from './components/ReadinessGateCard';
import { Step2PanelCapture } from './components/Step2PanelCapture';
import { Step3MetersObd } from './components/Step3MetersObd';
import { Step4RoadTrial } from './components/Step4RoadTrial';
import { Step5FinalReport } from './components/Step5FinalReport';
import { TechnicianProfileModal } from './components/TechnicianProfileModal';
import {
  APP_BUILD_METADATA,
  DEFAULT_TECHNICIAN_PROFILE,
  getEnvBadgeClasses,
  TechnicianProfile,
} from './config/appConfig';

const STEP1_STORAGE_KEY = 'baycheck_pdi_step1_draft_v1';
const STEP2_STORAGE_KEY = 'baycheck_pdi_step2_panels_v1';
const STEP2_SEGMENTS_STORAGE_KEY = 'baycheck_pdi_step2_segments_v1';
const STEP3_STORAGE_KEY = 'baycheck_pdi_step3_meters_v1';
const STEP4_STORAGE_KEY = 'baycheck_pdi_step4_road_trial_v1';
const TECH_PROFILE_STORAGE_KEY = 'baycheck_pdi_technician_profile_v1';

function loadSavedSegmentsDraft(): InspectionSegmentsState {
  const base = createInitialSegmentsState();
  try {
    const raw = window.localStorage.getItem(STEP2_SEGMENTS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<InspectionSegmentsState>;
    return {
      sides: { ...base.sides, ...(parsed.sides ?? {}) },
      electricals: { ...base.electricals, ...(parsed.electricals ?? {}) },
      fluids: { ...base.fluids, ...(parsed.fluids ?? {}) },
      mechanical: { ...base.mechanical, ...(parsed.mechanical ?? {}) },
    };
  } catch {
    return base;
  }
}

function loadSavedTechnicianProfile(): TechnicianProfile {
  try {
    const raw = window.localStorage.getItem(TECH_PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_TECHNICIAN_PROFILE;
    const parsed = JSON.parse(raw) as Partial<TechnicianProfile>;
    return {
      name:
        typeof parsed.name === 'string' && parsed.name.trim()
          ? parsed.name
          : DEFAULT_TECHNICIAN_PROFILE.name,
      inspectorId:
        typeof parsed.inspectorId === 'string'
          ? parsed.inspectorId
          : DEFAULT_TECHNICIAN_PROFILE.inspectorId,
    };
  } catch {
    return DEFAULT_TECHNICIAN_PROFILE;
  }
}

function loadSavedStep1Draft(): Step1IntakeState {
  try {
    const raw = window.localStorage.getItem(STEP1_STORAGE_KEY);
    if (!raw) return INITIAL_STEP1_STATE;
    const parsed = JSON.parse(raw) as Partial<Step1IntakeState>;
    return {
      vehicle: {
        ...INITIAL_STEP1_STATE.vehicle,
        ...(parsed.vehicle ?? {}),
      },
      vinPhoto: parsed.vinPhoto ?? null,
      tools: {
        ...INITIAL_STEP1_STATE.tools,
        ...(parsed.tools ?? {}),
      },
      baselineVoltageV:
        typeof parsed.baselineVoltageV === 'string'
          ? parsed.baselineVoltageV
          : '',
    };
  } catch {
    return INITIAL_STEP1_STATE;
  }
}

function loadSavedStep2Draft(): Step2PanelsState {
  const base = createInitialPanelsState();
  try {
    const raw = window.localStorage.getItem(STEP2_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Step2PanelsState;
    for (const key of Object.keys(base)) {
      if (parsed[key]) {
        base[key] = {
          panelId: key,
          markedClean: Boolean(parsed[key].markedClean),
          photos: Array.isArray(parsed[key].photos) ? parsed[key].photos : [],
          videos: Array.isArray(parsed[key].videos) ? parsed[key].videos : [],
          imperfections: Array.isArray(parsed[key].imperfections)
            ? parsed[key].imperfections
            : [],
        };
      }
    }
    return base;
  } catch {
    return base;
  }
}

function loadSavedStep3Draft(fallbackVoltage: string): Step3MetersState {
  const base = createInitialStep3State(fallbackVoltage);
  try {
    const raw = window.localStorage.getItem(STEP3_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Step3MetersState>;
    const mergedPaint = { ...base.paint };
    if (parsed.paint) {
      for (const id of Object.keys(mergedPaint)) {
        if (parsed.paint[id]) {
          mergedPaint[id] = {
            ...mergedPaint[id],
            ...parsed.paint[id],
          };
        }
      }
    }

    const mergedTyres = { ...base.tyres };
    if (parsed.tyres) {
      for (const pos of Object.keys(mergedTyres) as TyrePositionId[]) {
        if (parsed.tyres[pos]) {
          mergedTyres[pos] = {
            ...mergedTyres[pos],
            ...parsed.tyres[pos],
          };
        }
      }
    }

    return {
      paint: mergedPaint,
      tyres: mergedTyres,
      batteryObd: {
        ...base.batteryObd,
        ...(parsed.batteryObd ?? {}),
        dtcs: Array.isArray(parsed.batteryObd?.dtcs)
          ? parsed.batteryObd.dtcs
          : [],
      },
    };
  } catch {
    return base;
  }
}

function loadSavedStep4Draft(): Step4RoadTrialState {
  const base = createInitialStep4State();
  try {
    const raw = window.localStorage.getItem(STEP4_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Step4RoadTrialState>;
    return {
      prompts: {
        ...base.prompts,
        ...(parsed.prompts ?? {}),
      },
      durationSeconds:
        typeof parsed.durationSeconds === 'number' ? parsed.durationSeconds : 0,
      waveformBars: Array.isArray(parsed.waveformBars)
        ? parsed.waveformBars
        : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
      audioFilePath:
        typeof parsed.audioFilePath === 'string' ? parsed.audioFilePath : null,
    };
  } catch {
    return base;
  }
}

export default function App() {
  const [intakeState, setIntakeState] = useState<Step1IntakeState>(() =>
    loadSavedStep1Draft()
  );
  const [panelsState, setPanelsState] = useState<Step2PanelsState>(() =>
    loadSavedStep2Draft()
  );
  const [segmentsState, setSegmentsState] = useState<InspectionSegmentsState>(
    () => loadSavedSegmentsDraft()
  );
  const [metersState, setMetersState] = useState<Step3MetersState>(() =>
    loadSavedStep3Draft(loadSavedStep1Draft().baselineVoltageV)
  );
  const [roadTrialState, setRoadTrialState] = useState<Step4RoadTrialState>(
    () => loadSavedStep4Draft()
  );
  const [technicianProfile, setTechnicianProfile] = useState<TechnicianProfile>(
    () => loadSavedTechnicianProfile()
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeStep, setActiveStep] = useState<ActiveStep>(1);
  const [samplePresetIndex, setSamplePresetIndex] = useState(0);
  const [sampleNotice, setSampleNotice] = useState<string | null>(null);

  const validation = useMemo(() => validateStep1(intakeState), [intakeState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STEP1_STORAGE_KEY, JSON.stringify(intakeState));
    } catch {
      // Ignore storage quota limits on large uploaded files
    }
  }, [intakeState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STEP2_STORAGE_KEY, JSON.stringify(panelsState));
    } catch {
      // Ignore storage quota limits on large uploaded files
    }
  }, [panelsState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STEP2_SEGMENTS_STORAGE_KEY,
        JSON.stringify(segmentsState)
      );
    } catch {
      // Ignore storage quota limits
    }
  }, [segmentsState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STEP3_STORAGE_KEY, JSON.stringify(metersState));
    } catch {
      // Ignore storage quota limits
    }
  }, [metersState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STEP4_STORAGE_KEY,
        JSON.stringify(roadTrialState)
      );
    } catch {
      // Ignore storage quota limits
    }
  }, [roadTrialState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        TECH_PROFILE_STORAGE_KEY,
        JSON.stringify(technicianProfile)
      );
    } catch {
      // Ignore storage quota limits
    }
  }, [technicianProfile]);

  useEffect(() => {
    if (!sampleNotice) return;
    const timer = window.setTimeout(() => setSampleNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [sampleNotice]);

  // Step 1 handlers
  const handleVehicleFieldChange = <K extends keyof VehicleIntakeData>(
    field: K,
    value: VehicleIntakeData[K]
  ) => {
    setIntakeState((prev) => ({
      ...prev,
      vehicle: {
        ...prev.vehicle,
        [field]: value,
      },
    }));
  };

  const handleAttachPhoto = (photo: VinOdometerPhoto) => {
    setIntakeState((prev) => ({
      ...prev,
      vinPhoto: photo,
    }));
  };

  const handleRemovePhoto = () => {
    setIntakeState((prev) => ({
      ...prev,
      vinPhoto: null,
    }));
  };

  const handleToggleTool = (id: ToolId) => {
    setIntakeState((prev) => ({
      ...prev,
      tools: {
        ...prev.tools,
        [id]: !prev.tools[id],
      },
    }));
  };

  const handleToggleAllTools = (checked: boolean) => {
    setIntakeState((prev) => ({
      ...prev,
      tools: {
        paintGauge: checked,
        treadGauge: checked,
        multimeter: checked,
        batteryTester: checked,
        obd2Scanner: checked,
      },
    }));
  };

  const handleVoltageChange = (value: string) => {
    setIntakeState((prev) => ({
      ...prev,
      baselineVoltageV: value,
    }));
  };

  // Step 2 panel capture & imperfection tagging handlers
  const handleAddPanelPhoto = (panelId: string, photo: PanelPhotoCapture) => {
    setPanelsState((prev) => {
      const current = prev[panelId] ?? {
        panelId,
        markedClean: false,
        photos: [],
        videos: [],
        imperfections: [],
      };
      return {
        ...prev,
        [panelId]: {
          ...current,
          photos: [...current.photos, photo],
        },
      };
    });
  };

  const handleDeletePanelPhoto = (panelId: string, photoId: string) => {
    setPanelsState((prev) => {
      const current = prev[panelId];
      if (!current) return prev;
      const remainingPins = current.imperfections
        .filter((pin) => pin.photoId !== photoId)
        .map((pin, idx) => ({ ...pin, pinNumber: idx + 1 }));
      return {
        ...prev,
        [panelId]: {
          ...current,
          photos: current.photos.filter((p) => p.id !== photoId),
          imperfections: remainingPins,
        },
      };
    });
  };

  const handleAddPanelVideo = (panelId: string, video: PanelVideoCapture) => {
    setPanelsState((prev) => {
      const current = prev[panelId] ?? {
        panelId,
        markedClean: false,
        photos: [],
        videos: [],
        imperfections: [],
      };
      return {
        ...prev,
        [panelId]: {
          ...current,
          videos: [...current.videos, video],
        },
      };
    });
  };

  const handleDeletePanelVideo = (panelId: string, videoId: string) => {
    setPanelsState((prev) => {
      const current = prev[panelId];
      if (!current) return prev;
      return {
        ...prev,
        [panelId]: {
          ...current,
          videos: current.videos.filter((v) => v.id !== videoId),
        },
      };
    });
  };

  const handleToggleMarkPanelClean = (panelId: string) => {
    setPanelsState((prev) => {
      const current = prev[panelId];
      if (!current || current.imperfections.length > 0) return prev;
      return {
        ...prev,
        [panelId]: {
          ...current,
          markedClean: !current.markedClean,
        },
      };
    });
  };

  const handleSavePanelPin = (
    panelId: string,
    payload: {
      existingPinId?: string;
      photoId: string;
      nx: number;
      ny: number;
      defectType: DefectType;
      severity: DefectSeverity;
      note: string;
    }
  ) => {
    setPanelsState((prev) => {
      const current = prev[panelId];
      if (!current) return prev;

      if (payload.existingPinId) {
        return {
          ...prev,
          [panelId]: {
            ...current,
            markedClean: false,
            imperfections: current.imperfections.map((pin) =>
              pin.id === payload.existingPinId
                ? {
                    ...pin,
                    defectType: payload.defectType,
                    severity: payload.severity,
                    note: payload.note,
                  }
                : pin
            ),
          },
        };
      }

      const newPin = {
        id: `pin-${panelId}-${Date.now()}`,
        photoId: payload.photoId,
        pinNumber: current.imperfections.length + 1,
        nx: payload.nx,
        ny: payload.ny,
        defectType: payload.defectType,
        severity: payload.severity,
        note: payload.note,
        createdAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      return {
        ...prev,
        [panelId]: {
          ...current,
          markedClean: false,
          imperfections: [...current.imperfections, newPin],
        },
      };
    });
  };

  const handleDeletePanelPin = (panelId: string, pinId: string) => {
    setPanelsState((prev) => {
      const current = prev[panelId];
      if (!current) return prev;
      const renumbered = current.imperfections
        .filter((pin) => pin.id !== pinId)
        .map((pin, idx) => ({ ...pin, pinNumber: idx + 1 }));
      return {
        ...prev,
        [panelId]: {
          ...current,
          imperfections: renumbered,
        },
      };
    });
  };

  // Step 2 Segment handlers (4-side photos & colour mismatch, outer electricals, mechanical & fluids)
  const handleCaptureSidePhoto = (
    side: ExteriorSideId,
    photo: ExteriorSidePhoto
  ) => {
    setSegmentsState((prev) => ({
      ...prev,
      sides: {
        ...prev.sides,
        [side]: { ...prev.sides[side], photo },
      },
    }));
  };

  const handleRemoveSidePhoto = (side: ExteriorSideId) => {
    setSegmentsState((prev) => ({
      ...prev,
      sides: {
        ...prev.sides,
        [side]: { ...prev.sides[side], photo: null },
      },
    }));
  };

  const handleToggleColourMismatch = (side: ExteriorSideId) => {
    setSegmentsState((prev) => ({
      ...prev,
      sides: {
        ...prev.sides,
        [side]: {
          ...prev.sides[side],
          hasColourMismatch: !prev.sides[side].hasColourMismatch,
        },
      },
    }));
  };

  const handleUpdateMismatchNote = (side: ExteriorSideId, note: string) => {
    setSegmentsState((prev) => ({
      ...prev,
      sides: {
        ...prev.sides,
        [side]: { ...prev.sides[side], mismatchNote: note },
      },
    }));
  };

  const handleUpdateElectricalStatus = (id: string, status: CheckStatus) => {
    setSegmentsState((prev) => ({
      ...prev,
      electricals: {
        ...prev.electricals,
        [id]: { ...prev.electricals[id], status },
      },
    }));
  };

  const handleUpdateElectricalNote = (id: string, note: string) => {
    setSegmentsState((prev) => ({
      ...prev,
      electricals: {
        ...prev.electricals,
        [id]: { ...prev.electricals[id], note },
      },
    }));
  };

  const handleToggleOrvmDirection = (
    id: string,
    axis: keyof OrvmDirections
  ) => {
    setSegmentsState((prev) => {
      const current = prev.electricals[id];
      if (!current?.directions) return prev;
      const nextDirs: OrvmDirections = {
        ...current.directions,
        [axis]: !current.directions[axis],
      };
      const allGood =
        nextDirs.up && nextDirs.down && nextDirs.left && nextDirs.right;
      return {
        ...prev,
        electricals: {
          ...prev.electricals,
          [id]: {
            ...current,
            directions: nextDirs,
            status: allGood ? current.status : 'Issue',
          },
        },
      };
    });
  };

  const handleMarkAllElectricalPendingOk = () => {
    setSegmentsState((prev) => {
      const nextElectricals = { ...prev.electricals };
      for (const item of ELECTRICAL_CHECK_ITEMS) {
        if (nextElectricals[item.id]?.status === 'Pending') {
          nextElectricals[item.id] = {
            ...nextElectricals[item.id],
            status: 'OK',
          };
        }
      }
      return { ...prev, electricals: nextElectricals };
    });
  };

  const handleUpdateFluidLevel = (id: string, level: FluidLevelStatus) => {
    setSegmentsState((prev) => ({
      ...prev,
      fluids: {
        ...prev.fluids,
        [id]: { ...prev.fluids[id], level },
      },
    }));
  };

  const handleToggleFluidLeak = (id: string) => {
    setSegmentsState((prev) => ({
      ...prev,
      fluids: {
        ...prev.fluids,
        [id]: {
          ...prev.fluids[id],
          leakNoted: !prev.fluids[id].leakNoted,
        },
      },
    }));
  };

  const handleUpdateFluidNote = (id: string, note: string) => {
    setSegmentsState((prev) => ({
      ...prev,
      fluids: {
        ...prev.fluids,
        [id]: { ...prev.fluids[id], note },
      },
    }));
  };

  const handleUpdateMechanicalStatus = (id: string, status: CheckStatus) => {
    setSegmentsState((prev) => ({
      ...prev,
      mechanical: {
        ...prev.mechanical,
        [id]: { ...prev.mechanical[id], status },
      },
    }));
  };

  const handleSelectMechanicalTag = (id: string, tag: string) => {
    setSegmentsState((prev) => {
      const current = prev.mechanical[id];
      const nextTag = current.conditionTag === tag ? '' : tag;
      const isNormal =
        tag.includes('Normal') ||
        tag.includes('Smooth') ||
        tag.includes('Dry') ||
        tag.includes('No Misfire') ||
        tag.includes('Firm');
      const isNa = tag.startsWith('N/A');
      return {
        ...prev,
        mechanical: {
          ...prev.mechanical,
          [id]: {
            ...current,
            conditionTag: nextTag,
            status:
              nextTag === ''
                ? current.status
                : isNa
                  ? 'N/A'
                  : isNormal
                    ? 'OK'
                    : 'Issue',
          },
        },
      };
    });
  };

  const handleUpdateMechanicalNote = (id: string, note: string) => {
    setSegmentsState((prev) => ({
      ...prev,
      mechanical: {
        ...prev.mechanical,
        [id]: { ...prev.mechanical[id], note },
      },
    }));
  };

  // Step 3 Meters & OBD handlers
  const handleUpdatePaint = (
    panelId: string,
    zone: 'top' | 'mid' | 'low',
    value: string
  ) => {
    setMetersState((prev) => ({
      ...prev,
      paint: {
        ...prev.paint,
        [panelId]: {
          ...(prev.paint[panelId] ?? { panelId, top: '', mid: '', low: '' }),
          [zone]: value,
        },
      },
    }));
  };

  const handleUpdateTyre = <K extends keyof TyreConditionReading>(
    position: TyrePositionId,
    field: K,
    value: TyreConditionReading[K]
  ) => {
    setMetersState((prev) => ({
      ...prev,
      tyres: {
        ...prev.tyres,
        [position]: {
          ...prev.tyres[position],
          [field]: value,
        },
      },
    }));
  };

  const handleUpdateBatteryMetric = (
    field: 'restingVoltageV' | 'loadSohPercent' | 'chargingVoltageV',
    value: string
  ) => {
    setMetersState((prev) => ({
      ...prev,
      batteryObd: {
        ...prev.batteryObd,
        [field]: value,
      },
    }));
  };

  const handleToggleZeroDtcs = (enabled: boolean) => {
    setMetersState((prev) => ({
      ...prev,
      batteryObd: {
        ...prev.batteryObd,
        zeroDtcsFound: enabled,
        dtcs: enabled ? [] : prev.batteryObd.dtcs,
      },
    }));
  };

  const handleAddDtc = (entry: Omit<ObdDtcEntry, 'id'>) => {
    setMetersState((prev) => ({
      ...prev,
      batteryObd: {
        ...prev.batteryObd,
        zeroDtcsFound: false,
        dtcs: [
          ...prev.batteryObd.dtcs,
          {
            ...entry,
            id: `dtc-${Date.now()}`,
          },
        ],
      },
    }));
  };

  const handleRemoveDtc = (id: string) => {
    setMetersState((prev) => ({
      ...prev,
      batteryObd: {
        ...prev.batteryObd,
        dtcs: prev.batteryObd.dtcs.filter((d) => d.id !== id),
      },
    }));
  };

  // Step 4 Road Trial Audio handlers
  const handleToggleDrivingPrompt = (promptId: DrivingPromptId) => {
    setRoadTrialState((prev) => ({
      ...prev,
      prompts: {
        ...prev.prompts,
        [promptId]: !prev.prompts[promptId],
      },
    }));
  };

  const handleUpdateAudioTake = (payload: {
    durationSeconds: number;
    waveformBars: number[];
    audioFilePath: string | null;
  }) => {
    setRoadTrialState((prev) => ({
      ...prev,
      durationSeconds: payload.durationSeconds,
      waveformBars: payload.waveformBars,
      audioFilePath: payload.audioFilePath,
    }));
  };

  const handleAddAcousticEvent = (
    entry: Omit<AcousticEvent, 'id'>
  ): AcousticEvent => {
    const created: AcousticEvent = {
      ...entry,
      id: `evt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };
    setRoadTrialState((prev) => ({
      ...prev,
      events: [...prev.events, created],
    }));
    return created;
  };

  const handleUpdateAcousticEventNote = (eventId: string, note: string) => {
    setRoadTrialState((prev) => ({
      ...prev,
      events: prev.events.map((evt) =>
        evt.id === eventId ? { ...evt, note } : evt
      ),
    }));
  };

  const handleDeleteAcousticEvent = (eventId: string) => {
    setRoadTrialState((prev) => ({
      ...prev,
      events: prev.events.filter((evt) => evt.id !== eventId),
    }));
  };

  const handleResetAudioTake = () => {
    setRoadTrialState((prev) => ({
      ...prev,
      durationSeconds: 0,
      waveformBars: [],
      events: [],
      audioFilePath: null,
    }));
  };

  const navigateToStep = (step: ActiveStep) => {
    if (step !== 1 && !validation.isReady) return;
    if (step === 3) {
      setMetersState((prev) => {
        if (
          !prev.batteryObd.restingVoltageV.trim() &&
          intakeState.baselineVoltageV.trim()
        ) {
          return {
            ...prev,
            batteryObd: {
              ...prev.batteryObd,
              restingVoltageV: intakeState.baselineVoltageV,
            },
          };
        }
        return prev;
      });
    }
    setActiveStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickFillSample = () => {
    if (activeStep === 2) {
      setPanelsState(createSampleStep2State(intakeState.vehicle.powertrain));
      setSegmentsState(createSampleSegmentsState(intakeState.vehicle.powertrain));
      setSampleNotice(
        `Loaded sample 4-side photos & colour mismatch, inline panel captures, outer electricals, and mechanical/fluid checks for ${intakeState.vehicle.powertrain} mode.`
      );
      return;
    }

    if (activeStep === 3) {
      setMetersState(
        createSampleStep3State(
          intakeState.vehicle.powertrain,
          intakeState.baselineVoltageV
        )
      );
      setSampleNotice(
        `Loaded sample micron readings (with Factory, Thick/Polish, and Repaint alerts), 5-tyre tread matrix, and OBD diagnostics.`
      );
      return;
    }

    if (activeStep === 4) {
      setRoadTrialState(createSampleStep4State(intakeState.vehicle.powertrain));
      setSampleNotice(
        `Loaded sample 68.4s road trial audio waveform, 4 completed maneuvers, and 4 timestamped acoustic events.`
      );
      return;
    }

    if (activeStep === 5) {
      const pt = intakeState.vehicle.powertrain;
      setPanelsState(createSampleStep2State(pt));
      setSegmentsState(createSampleSegmentsState(pt));
      setMetersState(createSampleStep3State(pt, intakeState.baselineVoltageV));
      setRoadTrialState(createSampleStep4State(pt));
      setSampleNotice(
        `Populated full end-to-end sample findings across Panels, Electricals, Mechanical/Fluids, Paint/Tyres/OBD, and Road Trial Audio.`
      );
      return;
    }

    const preset = SAMPLE_PRESETS[samplePresetIndex % SAMPLE_PRESETS.length];
    setIntakeState({
      vehicle: { ...preset.state.vehicle },
      vinPhoto: preset.state.vinPhoto ? { ...preset.state.vinPhoto } : null,
      tools: { ...preset.state.tools },
      baselineVoltageV: preset.state.baselineVoltageV,
    });
    setSamplePresetIndex((prev) => (prev + 1) % SAMPLE_PRESETS.length);
    setSampleNotice(
      `Loaded ${preset.label} — click again to cycle EV, ICE, and AMT presets, or proceed through Steps 2–4.`
    );
  };

  const handleResetForm = () => {
    setIntakeState(INITIAL_STEP1_STATE);
    setPanelsState(createInitialPanelsState());
    setSegmentsState(createInitialSegmentsState());
    setMetersState(createInitialStep3State(''));
    setRoadTrialState(createInitialStep4State());
    setActiveStep(1);
    setSampleNotice(null);
    try {
      window.localStorage.removeItem(STEP1_STORAGE_KEY);
      window.localStorage.removeItem(STEP2_STORAGE_KEY);
      window.localStorage.removeItem(STEP2_SEGMENTS_STORAGE_KEY);
      window.localStorage.removeItem(STEP3_STORAGE_KEY);
      window.localStorage.removeItem(STEP4_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleJumpToRequirement = (section: MissingRequirement['section']) => {
    const targetId =
      section === 'vehicle'
        ? 'section-vehicle-intake'
        : section === 'photo'
          ? 'section-vin-photo'
          : section === 'tools'
            ? 'section-tool-readiness'
            : 'section-baseline-voltage';

    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const hasAnyInput =
    Object.values(intakeState.vehicle).some(
      (val, idx) => idx !== 9 && String(val).trim().length > 0
    ) ||
    Boolean(intakeState.vinPhoto) ||
    Object.values(intakeState.tools).some(Boolean) ||
    intakeState.baselineVoltageV.trim().length > 0;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
      <TopBar
        activeStep={activeStep}
        step1Ready={validation.isReady}
        onSelectStep={navigateToStep}
        onQuickFillSample={handleQuickFillSample}
      />

      {sampleNotice && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div
            role="status"
            className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs sm:text-sm text-blue-900 flex items-center justify-between gap-3"
          >
            <span>{sampleNotice}</span>
            <button
              type="button"
              onClick={() => setSampleNotice(null)}
              className="text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {activeStep === 1 && (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 lg:pb-12">
          {/* Page Header */}
          <div className="flex flex-wrap items-end justify-between gap-4 pb-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Step 1 of 5</span>
                <span aria-hidden="true">·</span>
                <span>Pre-Delivery Inspection</span>
                <span aria-hidden="true">·</span>
                <span>Powertrain: {intakeState.vehicle.powertrain}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
                Intake &amp; Tool Readiness
              </h1>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                Log vehicle identity, attach a VIN and odometer verification photo, confirm diagnostic tools, and record the resting 12V battery baseline before panel capture.
              </p>
            </div>

            {hasAnyInput && (
              <button
                type="button"
                onClick={handleResetForm}
                className="min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Clear Form</span>
              </button>
            )}
          </div>

          {/* Responsive 2-Column Workspace (1440px Desktop) / Ergonomic Stack (Mobile) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              <VehicleIntakeSection
                vehicle={intakeState.vehicle}
                vinPhoto={intakeState.vinPhoto}
                completedCount={validation.vehicleFieldsCompleted}
                totalCount={validation.vehicleFieldsTotal}
                onFieldChange={handleVehicleFieldChange}
                onAttachPhoto={handleAttachPhoto}
                onRemovePhoto={handleRemovePhoto}
              />
            </div>

            <div className="lg:col-span-5 space-y-6">
              <ToolReadinessSection
                tools={intakeState.tools}
                toolsCompleted={validation.toolsCompleted}
                toolsTotal={validation.toolsTotal}
                baselineVoltageV={intakeState.baselineVoltageV}
                voltageAssessment={validation.voltageAssessment}
                powertrain={intakeState.vehicle.powertrain}
                onToggleTool={handleToggleTool}
                onToggleAllTools={handleToggleAllTools}
                onVoltageChange={handleVoltageChange}
              />

              <ReadinessGateCard
                validation={validation}
                onProceed={() => navigateToStep(2)}
                onJumpToRequirement={handleJumpToRequirement}
              />
            </div>
          </div>
        </main>
      )}

      {activeStep === 2 && (
        <Step2PanelCapture
          intakeState={intakeState}
          panelsState={panelsState}
          metersState={metersState}
          segmentsState={segmentsState}
          onBackToStep1={() => navigateToStep(1)}
          onProceedToStep3={() => navigateToStep(3)}
          onAddPhoto={handleAddPanelPhoto}
          onDeletePhoto={handleDeletePanelPhoto}
          onAddVideo={handleAddPanelVideo}
          onDeleteVideo={handleDeletePanelVideo}
          onToggleMarkClean={handleToggleMarkPanelClean}
          onSavePin={handleSavePanelPin}
          onDeletePin={handleDeletePanelPin}
          onUpdatePaint={handleUpdatePaint}
          onCaptureSidePhoto={handleCaptureSidePhoto}
          onRemoveSidePhoto={handleRemoveSidePhoto}
          onToggleColourMismatch={handleToggleColourMismatch}
          onUpdateMismatchNote={handleUpdateMismatchNote}
          onUpdateElectricalStatus={handleUpdateElectricalStatus}
          onUpdateElectricalNote={handleUpdateElectricalNote}
          onToggleOrvmDirection={handleToggleOrvmDirection}
          onMarkAllElectricalPendingOk={handleMarkAllElectricalPendingOk}
          onUpdateFluidLevel={handleUpdateFluidLevel}
          onToggleFluidLeak={handleToggleFluidLeak}
          onUpdateFluidNote={handleUpdateFluidNote}
          onUpdateMechanicalStatus={handleUpdateMechanicalStatus}
          onSelectMechanicalTag={handleSelectMechanicalTag}
          onUpdateMechanicalNote={handleUpdateMechanicalNote}
        />
      )}

      {activeStep === 3 && (
        <Step3MetersObd
          intakeState={intakeState}
          metersState={metersState}
          onBackToStep2={() => navigateToStep(2)}
          onProceedToStep4={() => navigateToStep(4)}
          onUpdatePaint={handleUpdatePaint}
          onUpdateTyre={handleUpdateTyre}
          onUpdateBatteryMetric={handleUpdateBatteryMetric}
          onToggleZeroDtcs={handleToggleZeroDtcs}
          onAddDtc={handleAddDtc}
          onRemoveDtc={handleRemoveDtc}
        />
      )}

      {activeStep === 4 && (
        <Step4RoadTrial
          intakeState={intakeState}
          roadTrialState={roadTrialState}
          onBackToStep3={() => navigateToStep(3)}
          onProceedToStep5={() => navigateToStep(5)}
          onTogglePrompt={handleToggleDrivingPrompt}
          onUpdateAudioTake={handleUpdateAudioTake}
          onAddAcousticEvent={handleAddAcousticEvent}
          onUpdateAcousticEventNote={handleUpdateAcousticEventNote}
          onDeleteAcousticEvent={handleDeleteAcousticEvent}
          onResetAudioTake={handleResetAudioTake}
        />
      )}

      {activeStep === 5 && (
        <Step5FinalReport
          intakeState={intakeState}
          panelsState={panelsState}
          segmentsState={segmentsState}
          metersState={metersState}
          roadTrialState={roadTrialState}
          technicianProfile={technicianProfile}
          onJumpToStep={navigateToStep}
          onOpenTechnicianSettings={() => setSettingsOpen(true)}
        />
      )}

      {/* Quiet App Build & Technician Profile Footer (Steps 1-4; Step 5 has its own report provenance footer) */}
      {activeStep !== 5 && (
        <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 lg:pb-8">
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-slate-700">
                {APP_BUILD_METADATA.appName}
              </span>
              <span className="font-mono tabular-nums">
                v{APP_BUILD_METADATA.fullVersion}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-semibold ${getEnvBadgeClasses(
                  APP_BUILD_METADATA.envBadgeLabel
                )}`}
              >
                {APP_BUILD_METADATA.envBadgeLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>Inspector: {technicianProfile.name}</span>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="font-medium text-slate-600 hover:text-blue-700 underline underline-offset-2 whitespace-nowrap cursor-pointer"
            >
              Technician Profile &amp; Build Settings
            </button>
          </div>
        </footer>
      )}

      <TechnicianProfileModal
        open={settingsOpen}
        profile={technicianProfile}
        onUpdateProfile={setTechnicianProfile}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
