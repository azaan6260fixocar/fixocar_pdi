import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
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
  INITIAL_CREDENTIAL_AUDITS,
  INITIAL_CUSTOMER_VEHICLES,
  INITIAL_USER_PROFILES,
  INITIAL_WORKFLOW_PDI_REQUESTS,
} from './data/rbacSeedData';
import { evaluateFinalPdiReport } from './data/reportEngine';
import {
  AcousticEvent,
  CheckStatus,
  CredentialAuditEvent,
  CustomerVehicleRecord,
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
  PdiRequestRecord,
  Step1IntakeState,
  Step2PanelsState,
  Step3MetersState,
  Step4RoadTrialState,
  ToolId,
  TyreConditionReading,
  TyrePositionId,
  UserProfileRecord,
  VehicleIntakeData,
  VinOdometerPhoto,
} from './types/pdi';
import { ActiveStep, TopBar } from './components/TopBar';
import { TechnicianLoginPage } from './components/TechnicianLoginPage';
import { AllottedPdiListPage } from './components/AllottedPdiListPage';
import { CustomerDashboardPage } from './components/CustomerDashboardPage';
import { ManagerDispatchPage } from './components/ManagerDispatchPage';
import { AdminConsolePage } from './components/AdminConsolePage';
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
import {
  fetchCurrentUserProfile,
  getSupabaseWebClient,
  isSupabaseWebConfigured,
  signOutSupabase,
  syncAdminProfileUpdate,
  syncCustomerVehicleToSupabase,
} from './services/supabaseWebClient';

const PDI_REQUESTS_STORAGE_KEY = 'baycheck_pdi_requests_queue_v3';
const USER_PROFILES_STORAGE_KEY = 'baycheck_pdi_users_v1';
const CUSTOMER_VEHICLES_STORAGE_KEY = 'baycheck_pdi_vehicles_v1';
const CREDENTIAL_AUDITS_STORAGE_KEY = 'baycheck_pdi_cred_audits_v1';
const TECH_PROFILE_STORAGE_KEY = 'baycheck_pdi_technician_profile_v1';

interface SavedPdiDraft {
  intake: Step1IntakeState;
  panels: Step2PanelsState;
  segments: InspectionSegmentsState;
  meters: Step3MetersState;
  roadTrial: Step4RoadTrialState;
}

function getDraftStorageKey(pdiId: string): string {
  return `baycheck_pdi_draft_${pdiId}`;
}

function loadJsonArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T[];
    if (!Array.isArray(parsed) || parsed.length === 0) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
}

function loadSavedRequestsQueue(): PdiRequestRecord[] {
  return loadJsonArray<PdiRequestRecord>(
    PDI_REQUESTS_STORAGE_KEY,
    INITIAL_WORKFLOW_PDI_REQUESTS
  );
}

function buildInitialIntakeFromRequest(req: PdiRequestRecord): Step1IntakeState {
  return {
    vehicle: {
      pdiId: req.pdiId,
      customerId: req.customer.customerId,
      customerName: req.customer.name,
      customerEmail: req.customer.email,
      whatsappNumber: req.customer.phone,
      inspectionLocation: req.dealershipLocation,
      make: req.make,
      model: req.model,
      variant: req.variant,
      color: req.color,
      odometerKm: req.odometerKm,
      vinNumber: req.vinNumber,
      powertrain: req.powertrain,
    },
    vinPhoto: null,
    tools: { ...INITIAL_STEP1_STATE.tools },
    baselineVoltageV: '',
  };
}

function loadSavedDraftForRequest(req: PdiRequestRecord): SavedPdiDraft {
  const defaultIntake = buildInitialIntakeFromRequest(req);
  const defaultPanels = createInitialPanelsState();
  const defaultSegments = createInitialSegmentsState();
  const defaultMeters = createInitialStep3State('');
  const defaultRoadTrial = createInitialStep4State();

  try {
    const raw = window.localStorage.getItem(getDraftStorageKey(req.pdiId));
    if (!raw) {
      return {
        intake: defaultIntake,
        panels: defaultPanels,
        segments: defaultSegments,
        meters: defaultMeters,
        roadTrial: defaultRoadTrial,
      };
    }
    const parsed = JSON.parse(raw) as Partial<SavedPdiDraft>;

    const intake: Step1IntakeState = {
      vehicle: {
        ...defaultIntake.vehicle,
        ...(parsed.intake?.vehicle ?? {}),
        pdiId: req.pdiId,
        customerId: req.customer.customerId,
      },
      vinPhoto: parsed.intake?.vinPhoto ?? null,
      tools: {
        ...defaultIntake.tools,
        ...(parsed.intake?.tools ?? {}),
      },
      baselineVoltageV:
        typeof parsed.intake?.baselineVoltageV === 'string'
          ? parsed.intake.baselineVoltageV
          : '',
    };

    const panels: Step2PanelsState = { ...defaultPanels };
    if (parsed.panels) {
      for (const key of Object.keys(panels)) {
        const saved = parsed.panels[key];
        if (saved) {
          panels[key] = {
            panelId: key,
            markedClean: Boolean(saved.markedClean),
            photos: Array.isArray(saved.photos) ? saved.photos : [],
            videos: Array.isArray(saved.videos) ? saved.videos : [],
            imperfections: Array.isArray(saved.imperfections)
              ? saved.imperfections
              : [],
          };
        }
      }
    }

    const segments: InspectionSegmentsState = {
      sides: { ...defaultSegments.sides, ...(parsed.segments?.sides ?? {}) },
      electricals: {
        ...defaultSegments.electricals,
        ...(parsed.segments?.electricals ?? {}),
      },
      fluids: { ...defaultSegments.fluids, ...(parsed.segments?.fluids ?? {}) },
      mechanical: {
        ...defaultSegments.mechanical,
        ...(parsed.segments?.mechanical ?? {}),
      },
    };

    const metersBase = createInitialStep3State(intake.baselineVoltageV);
    const mergedPaint = { ...metersBase.paint };
    if (parsed.meters?.paint) {
      for (const id of Object.keys(mergedPaint)) {
        if (parsed.meters.paint[id]) {
          mergedPaint[id] = { ...mergedPaint[id], ...parsed.meters.paint[id] };
        }
      }
    }
    const mergedTyres = { ...metersBase.tyres };
    if (parsed.meters?.tyres) {
      for (const pos of Object.keys(mergedTyres) as TyrePositionId[]) {
        if (parsed.meters.tyres[pos]) {
          mergedTyres[pos] = { ...mergedTyres[pos], ...parsed.meters.tyres[pos] };
        }
      }
    }
    const meters: Step3MetersState = {
      paint: mergedPaint,
      tyres: mergedTyres,
      batteryObd: {
        ...metersBase.batteryObd,
        ...(parsed.meters?.batteryObd ?? {}),
        dtcs: Array.isArray(parsed.meters?.batteryObd?.dtcs)
          ? parsed.meters.batteryObd.dtcs
          : [],
      },
    };

    const roadTrial: Step4RoadTrialState = {
      prompts: {
        ...defaultRoadTrial.prompts,
        ...(parsed.roadTrial?.prompts ?? {}),
      },
      durationSeconds:
        typeof parsed.roadTrial?.durationSeconds === 'number'
          ? parsed.roadTrial.durationSeconds
          : 0,
      waveformBars: Array.isArray(parsed.roadTrial?.waveformBars)
        ? parsed.roadTrial.waveformBars
        : [],
      events: Array.isArray(parsed.roadTrial?.events)
        ? parsed.roadTrial.events
        : [],
      audioFilePath:
        typeof parsed.roadTrial?.audioFilePath === 'string'
          ? parsed.roadTrial.audioFilePath
          : null,
    };

    return { intake, panels, segments, meters, roadTrial };
  } catch {
    return {
      intake: defaultIntake,
      panels: defaultPanels,
      segments: defaultSegments,
      meters: defaultMeters,
      roadTrial: defaultRoadTrial,
    };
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

export default function App() {
  // Multi-Role Auth & Portal State (Supabase + Preview fallback)
  const [currentUser, setCurrentUser] = useState<UserProfileRecord | null>(null);
  const [userProfiles, setUserProfiles] = useState<UserProfileRecord[]>(() =>
    loadJsonArray<UserProfileRecord>(
      USER_PROFILES_STORAGE_KEY,
      INITIAL_USER_PROFILES
    )
  );
  const [customerVehicles, setCustomerVehicles] = useState<
    CustomerVehicleRecord[]
  >(() =>
    loadJsonArray<CustomerVehicleRecord>(
      CUSTOMER_VEHICLES_STORAGE_KEY,
      INITIAL_CUSTOMER_VEHICLES
    )
  );
  const [credentialAudits, setCredentialAudits] = useState<
    CredentialAuditEvent[]
  >(() =>
    loadJsonArray<CredentialAuditEvent>(
      CREDENTIAL_AUDITS_STORAGE_KEY,
      INITIAL_CREDENTIAL_AUDITS
    )
  );
  const [pdiRequests, setPdiRequests] = useState<PdiRequestRecord[]>(() =>
    loadSavedRequestsQueue()
  );
  const [activePdiId, setActivePdiId] = useState<string | null>(null);

  const [intakeState, setIntakeState] = useState<Step1IntakeState>(
    INITIAL_STEP1_STATE
  );
  const [panelsState, setPanelsState] = useState<Step2PanelsState>(() =>
    createInitialPanelsState()
  );
  const [segmentsState, setSegmentsState] = useState<InspectionSegmentsState>(
    () => createInitialSegmentsState()
  );
  const [metersState, setMetersState] = useState<Step3MetersState>(() =>
    createInitialStep3State('')
  );
  const [roadTrialState, setRoadTrialState] = useState<Step4RoadTrialState>(
    () => createInitialStep4State()
  );
  const [technicianProfile, setTechnicianProfile] = useState<TechnicianProfile>(
    () => loadSavedTechnicianProfile()
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeStep, setActiveStep] = useState<ActiveStep>(1);
  const [samplePresetIndex, setSamplePresetIndex] = useState(0);
  const [sampleNotice, setSampleNotice] = useState<string | null>(null);

  const validation = useMemo(() => validateStep1(intakeState), [intakeState]);

  // Hydrate Supabase Auth session on mount (including Google OAuth redirects)
  useEffect(() => {
    if (!isSupabaseWebConfigured()) return;
    const client = getSupabaseWebClient();
    if (!client) return;

    let mounted = true;
    const hydrate = async () => {
      const profile = await fetchCurrentUserProfile();
      if (!mounted || !profile) return;
      if (!profile.isActive) return;
      setCurrentUser(profile);
      setUserProfiles((prev) =>
        prev.some((u) => u.id === profile.id || u.email === profile.email)
          ? prev
          : [profile, ...prev]
      );
      setTechnicianProfile({
        name: profile.fullName,
        inspectorId: profile.employeeCode ?? profile.customerCode ?? 'INSP-01',
      });
    };

    void hydrate();

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (!session) {
        setCurrentUser(null);
        setActivePdiId(null);
      } else {
        void hydrate();
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Persist PDI requests, profiles, vehicles, and credential audits
  useEffect(() => {
    try {
      window.localStorage.setItem(
        PDI_REQUESTS_STORAGE_KEY,
        JSON.stringify(pdiRequests)
      );
      window.localStorage.setItem(
        USER_PROFILES_STORAGE_KEY,
        JSON.stringify(userProfiles)
      );
      window.localStorage.setItem(
        CUSTOMER_VEHICLES_STORAGE_KEY,
        JSON.stringify(customerVehicles)
      );
      window.localStorage.setItem(
        CREDENTIAL_AUDITS_STORAGE_KEY,
        JSON.stringify(credentialAudits)
      );
    } catch {
      // Ignore storage quota limits
    }
  }, [pdiRequests, userProfiles, customerVehicles, credentialAudits]);

  // Persist active PDI inspection draft keyed by unique pdiId
  useEffect(() => {
    if (!activePdiId) return;
    try {
      const payload: SavedPdiDraft = {
        intake: intakeState,
        panels: panelsState,
        segments: segmentsState,
        meters: metersState,
        roadTrial: roadTrialState,
      };
      window.localStorage.setItem(
        getDraftStorageKey(activePdiId),
        JSON.stringify(payload)
      );
    } catch {
      // Ignore storage quota limits on large uploaded files
    }
  }, [
    activePdiId,
    intakeState,
    panelsState,
    segmentsState,
    metersState,
    roadTrialState,
  ]);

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

  // Auth & Role Handlers
  const handleAuthenticated = (profile: UserProfileRecord) => {
    setCurrentUser(profile);
    setTechnicianProfile({
      name: profile.fullName,
      inspectorId: profile.employeeCode ?? profile.customerCode ?? 'INSP-01',
    });
    setActivePdiId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRegisterCustomerProfile = (profile: UserProfileRecord) => {
    setUserProfiles((prev) =>
      prev.some((u) => u.email.toLowerCase() === profile.email.toLowerCase())
        ? prev
        : [profile, ...prev]
    );
  };

  const handleSignOut = () => {
    void signOutSupabase();
    setActivePdiId(null);
    setCurrentUser(null);
    setSampleNotice(null);
  };

  // Customer Vehicle & Booking handlers
  const handleAddCustomerVehicle = (vehicle: CustomerVehicleRecord) => {
    setCustomerVehicles((prev) => [vehicle, ...prev]);
    void syncCustomerVehicleToSupabase(vehicle);
  };

  const handleCustomerSubmitPdi = (request: PdiRequestRecord) => {
    setPdiRequests((prev) => [request, ...prev]);
  };

  // Manager Dispatch handlers
  const handleAcceptRequest = (pdiId: string) => {
    const nowLabel = `Today · ${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    setPdiRequests((prev) =>
      prev.map((item) =>
        item.pdiId === pdiId
          ? {
              ...item,
              status: 'Accepted',
              acceptedByName: currentUser?.fullName ?? 'Dispatch Manager',
              acceptedAt: nowLabel,
              rejectionReason: undefined,
            }
          : item
      )
    );
  };

  const handleRejectRequest = (pdiId: string, reason: string) => {
    setPdiRequests((prev) =>
      prev.map((item) =>
        item.pdiId === pdiId
          ? {
              ...item,
              status: 'Rejected',
              rejectionReason: reason,
            }
          : item
      )
    );
  };

  const handleAllotInspector = (
    pdiId: string,
    inspector: UserProfileRecord
  ) => {
    const nowLabel = `Today · ${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    setPdiRequests((prev) =>
      prev.map((item) =>
        item.pdiId === pdiId
          ? {
              ...item,
              status: 'Assigned',
              assignedInspectorId: inspector.id,
              assignedInspectorCode: inspector.employeeCode,
              assignedInspectorName: inspector.fullName,
              assignedInspectorEmail: inspector.email,
              allottedByName: currentUser?.fullName ?? 'Dispatch Manager',
              allottedAt: nowLabel,
            }
          : item
      )
    );
  };

  // Admin Profile & Credential handlers
  const handleAdminCreateProfile = (
    profile: UserProfileRecord,
    auditSummary: string
  ) => {
    setUserProfiles((prev) => [profile, ...prev]);
    setCredentialAudits((prev) => [
      {
        id: `aud-${Date.now()}`,
        targetUserId: profile.id,
        targetName: profile.fullName,
        performedByName: currentUser?.fullName ?? 'System Admin',
        actionType: 'created_employee',
        summary: auditSummary,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleAdminUpdateProfile = (
    updated: UserProfileRecord,
    auditEvent?: Omit<CredentialAuditEvent, 'id' | 'createdAt'>
  ) => {
    setUserProfiles((prev) =>
      prev.map((u) => (u.id === updated.id ? updated : u))
    );
    void syncAdminProfileUpdate(updated);
    if (auditEvent) {
      setCredentialAudits((prev) => [
        {
          ...auditEvent,
          id: `aud-${Date.now()}`,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
  };

  const handleStartPdiRequest = (request: PdiRequestRecord) => {
    const draft = loadSavedDraftForRequest(request);
    setIntakeState(draft.intake);
    setPanelsState(draft.panels);
    setSegmentsState(draft.segments);
    setMetersState(draft.meters);
    setRoadTrialState(draft.roadTrial);
    setActivePdiId(request.pdiId);
    setActiveStep(request.status === 'Completed' ? 5 : 1);
    setSampleNotice(null);

    if (
      request.status === 'Assigned' &&
      currentUser &&
      currentUser.role !== 'customer'
    ) {
      setPdiRequests((prev) =>
        prev.map((item) =>
          item.pdiId === request.pdiId
            ? { ...item, status: 'In Progress' }
            : item
        )
      );
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateWalkInRequest = (created: PdiRequestRecord) => {
    const assigned: PdiRequestRecord = currentUser
      ? {
          ...created,
          assignedInspectorId: currentUser.id,
          assignedInspectorCode: currentUser.employeeCode,
          assignedInspectorName: currentUser.fullName,
          assignedInspectorEmail: currentUser.email,
        }
      : created;
    setPdiRequests((prev) => [assigned, ...prev]);
    handleStartPdiRequest(assigned);
  };

  const handleBackToQueue = () => {
    setActivePdiId(null);
    setSampleNotice(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
    if (step === 5 && activePdiId && currentUser?.role !== 'customer') {
      const reportEval = evaluateFinalPdiReport(
        intakeState,
        panelsState,
        metersState,
        roadTrialState,
        segmentsState
      );
      const completedStamp = new Date().toLocaleString([], {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      const highlights: string[] = [
        `${reportEval.counts.panelsClean} panels verified clean · ${reportEval.counts.totalDefectPins} defect pins logged.`,
        `${reportEval.counts.electricalIssues} electrical issues · ${reportEval.counts.mechanicalIssues + reportEval.counts.fluidIssues} mechanical/fluid flags.`,
        `${reportEval.counts.activeDtcs} active OBD2 DTCs · ${reportEval.counts.acousticEvents} road trial acoustic notes.`,
      ];
      setPdiRequests((prev) =>
        prev.map((item) =>
          item.pdiId === activePdiId
            ? {
                ...item,
                status: 'Completed',
                healthScore: reportEval.score,
                verdictLabel: reportEval.verdict,
                completedAt: completedStamp,
                reportHighlights: highlights,
              }
            : item
        )
      );
    }
    setActiveStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickFillSample = () => {
    if (activeStep === 2) {
      setPanelsState(createSampleStep2State(intakeState.vehicle.powertrain));
      setSegmentsState(createSampleSegmentsState(intakeState.vehicle.powertrain));
      setSampleNotice(
        `Loaded sample 4-side photos & colour mismatch, inline panel captures, outer electricals, and ${intakeState.vehicle.powertrain === 'EV' ? 'EV HV drivetrain & common chassis' : 'mechanical & fluid'} checks for ${intakeState.vehicle.powertrain} mode.`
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
        `Populated full end-to-end sample findings across Panels, Electricals, ${pt === 'EV' ? 'EV Drivetrain/Chassis' : 'Mechanical/Fluids'}, Paint/Tyres/OBD, and Road Trial Audio.`
      );
      return;
    }

    const preset =
      SAMPLE_PRESETS.find(
        (p) => p.state.vehicle.powertrain === intakeState.vehicle.powertrain
      ) ?? SAMPLE_PRESETS[samplePresetIndex % SAMPLE_PRESETS.length];
    setIntakeState((prev) => ({
      vehicle: {
        ...preset.state.vehicle,
        ...prev.vehicle,
        pdiId: prev.vehicle.pdiId || preset.state.vehicle.pdiId,
        customerId: prev.vehicle.customerId || preset.state.vehicle.customerId,
      },
      vinPhoto: preset.state.vinPhoto ? { ...preset.state.vinPhoto } : null,
      tools: { ...preset.state.tools },
      baselineVoltageV: preset.state.baselineVoltageV,
    }));
    setSamplePresetIndex((prev) => (prev + 1) % SAMPLE_PRESETS.length);
    setSampleNotice(
      `Verified tool readiness, baseline 12V voltage, and sample VIN photo for ${intakeState.vehicle.pdiId || preset.label}.`
    );
  };

  const handleResetForm = () => {
    const activeReq = pdiRequests.find((r) => r.pdiId === activePdiId);
    setIntakeState(
      activeReq ? buildInitialIntakeFromRequest(activeReq) : INITIAL_STEP1_STATE
    );
    setPanelsState(createInitialPanelsState());
    setSegmentsState(createInitialSegmentsState());
    setMetersState(createInitialStep3State(''));
    setRoadTrialState(createInitialStep4State());
    setActiveStep(1);
    setSampleNotice(null);
    if (activePdiId) {
      try {
        window.localStorage.removeItem(getDraftStorageKey(activePdiId));
      } catch {
        // Ignore storage errors
      }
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

  // Stage 1: Unified Multi-Role Login / Sign-Up / Google Auth
  if (!currentUser) {
    return (
      <TechnicianLoginPage
        userProfiles={userProfiles}
        onAuthenticated={handleAuthenticated}
        onRegisterCustomerProfile={handleRegisterCustomerProfile}
      />
    );
  }

  // Stage 2: Role-Specific Dashboards when no active inspection is open
  if (!activePdiId) {
    if (currentUser.role === 'customer') {
      return (
        <CustomerDashboardPage
          currentUser={currentUser}
          vehicles={customerVehicles}
          requests={pdiRequests}
          onAddVehicle={handleAddCustomerVehicle}
          onCreatePdiRequest={handleCustomerSubmitPdi}
          onOpenCompletedReport={handleStartPdiRequest}
          onSignOut={handleSignOut}
        />
      );
    }

    if (currentUser.role === 'manager') {
      return (
        <ManagerDispatchPage
          currentUser={currentUser}
          requests={pdiRequests}
          inspectors={userProfiles}
          onAcceptRequest={handleAcceptRequest}
          onRejectRequest={handleRejectRequest}
          onAllotInspector={handleAllotInspector}
          onSignOut={handleSignOut}
        />
      );
    }

    if (currentUser.role === 'admin') {
      return (
        <AdminConsolePage
          currentUser={currentUser}
          userProfiles={userProfiles}
          vehicles={customerVehicles}
          requests={pdiRequests}
          credentialAudits={credentialAudits}
          onCreateProfile={handleAdminCreateProfile}
          onUpdateProfile={handleAdminUpdateProfile}
          onAcceptRequest={handleAcceptRequest}
          onAllotInspector={handleAllotInspector}
          onLaunchInspection={handleStartPdiRequest}
          onSignOut={handleSignOut}
        />
      );
    }

    // Inspector & Technician Portal: show allotted requests assigned to this user (plus any unassigned ready jobs if none assigned yet)
    const assignedToMe = pdiRequests.filter(
      (req) =>
        (req.status === 'Assigned' ||
          req.status === 'In Progress' ||
          req.status === 'Completed') &&
        (req.assignedInspectorId === currentUser.id ||
          req.assignedInspectorEmail?.toLowerCase() ===
            currentUser.email.toLowerCase())
    );
    const inspectorQueue =
      assignedToMe.length > 0
        ? assignedToMe
        : pdiRequests.filter(
            (req) =>
              req.status === 'Assigned' ||
              req.status === 'In Progress' ||
              req.status === 'Completed'
          );

    return (
      <AllottedPdiListPage
        technician={{
          technicianId: currentUser.employeeCode ?? currentUser.id,
          name: currentUser.fullName,
          email: currentUser.email,
          bayZone: currentUser.bayZone ?? 'Field Operations',
          role: currentUser.role,
        }}
        requests={inspectorQueue}
        onStartRequest={handleStartPdiRequest}
        onCreateRequest={handleCreateWalkInRequest}
        onSignOut={handleSignOut}
      />
    );
  }

  const hasAnyInput =
    Boolean(intakeState.vinPhoto) ||
    Object.values(intakeState.tools).some(Boolean) ||
    intakeState.baselineVoltageV.trim().length > 0;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
      {currentUser.role === 'customer' ? (
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
          <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                BayCheck Certified PDI Report Dossier
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleBackToQueue}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Back to Dashboard</span>
              </button>
            </div>
          </div>
        </header>
      ) : (
        <TopBar
          activeStep={activeStep}
          step1Ready={validation.isReady}
          onSelectStep={navigateToStep}
          onQuickFillSample={handleQuickFillSample}
          onBackToQueue={handleBackToQueue}
        />
      )}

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
                <span className="font-mono font-semibold text-slate-800">
                  {intakeState.vehicle.pdiId}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-600">
                  {intakeState.vehicle.customerId}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-blue-700">
                  {intakeState.vehicle.powertrain}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
                Intake &amp; Tool Readiness
              </h1>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                Verify allotted customer &amp; vehicle details, open camera for VIN and odometer verification, confirm diagnostic tools, and record resting 12V battery voltage.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleBackToQueue}
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Allotted Queue</span>
              </button>
              {hasAnyInput && (
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Reset Draft</span>
                </button>
              )}
            </div>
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
          isCustomerView={currentUser.role === 'customer'}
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
