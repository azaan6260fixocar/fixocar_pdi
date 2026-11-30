export type PowertrainType = 'ICE' | 'AMT' | 'EV';

export type UserRole =
  | 'customer'
  | 'technician'
  | 'inspector'
  | 'manager'
  | 'admin';

export type AuthProviderType = 'email' | 'google';

export type InviteCredentialStatus =
  | 'active'
  | 'invited'
  | 'reset_pending'
  | 'suspended';

export interface UserProfileRecord {
  id: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  customerCode?: string;
  employeeCode?: string;
  bayZone?: string;
  department?: string;
  avatarUrl?: string;
  authProvider: AuthProviderType;
  isActive: boolean;
  mustResetPassword: boolean;
  inviteStatus: InviteCredentialStatus;
  lastCredentialActionAt?: string;
  createdAt: string;
}

export interface CustomerVehicleRecord {
  id: string;
  ownerUserId: string;
  customerCode: string;
  make: string;
  model: string;
  variant: string;
  color: string;
  vinNumber: string;
  registrationNo: string;
  odometerKm: string;
  powertrain: PowertrainType;
  dealershipLocation: string;
  createdAt: string;
}

export interface CredentialAuditEvent {
  id: string;
  targetUserId: string;
  targetName: string;
  performedByName: string;
  actionType:
    | 'created_employee'
    | 'role_changed'
    | 'password_reset_sent'
    | 'force_password_rotation'
    | 'account_suspended'
    | 'account_reactivated'
    | 'profile_updated';
  summary: string;
  createdAt: string;
}

export type ToolId =
  | 'paintGauge'
  | 'treadGauge'
  | 'multimeter'
  | 'batteryTester'
  | 'obd2Scanner';

export interface TechnicianSession {
  technicianId: string;
  name: string;
  email: string;
  bayZone: string;
  role?: UserRole;
}

export interface CustomerRecord {
  customerId: string;
  userId?: string;
  name: string;
  email: string;
  phone: string;
}

export type PdiType = 'new_car' | 'used_car';

export type PdiRequestStatus =
  | 'Requested'
  | 'Accepted'
  | 'Assigned'
  | 'In Progress'
  | 'Completed'
  | 'Rejected';

export interface PdiRequestRecord {
  pdiId: string;
  customer: CustomerRecord;
  vehicleId?: string;
  dealershipLocation: string;
  make: string;
  model: string;
  variant: string;
  color: string;
  vinNumber: string;
  odometerKm: string;
  powertrain: PowertrainType;
  pdiType?: PdiType;
  scheduledSlot: string;
  status: PdiRequestStatus;
  priorityNote?: string;
  acceptedByName?: string;
  acceptedAt?: string;
  assignedInspectorId?: string;
  assignedInspectorCode?: string;
  assignedInspectorName?: string;
  assignedInspectorEmail?: string;
  allottedByName?: string;
  allottedAt?: string;
  rejectionReason?: string;
  healthScore?: number;
  verdictLabel?: string;
  completedAt?: string;
  reportHighlights?: string[];
}

export interface VehicleIntakeData {
  pdiId: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  whatsappNumber: string;
  inspectionLocation: string;
  make: string;
  model: string;
  variant: string;
  color: string;
  odometerKm: string;
  vinNumber: string;
  powertrain: PowertrainType;
  pdiType?: PdiType;
}

export interface VinOdometerPhoto {
  localPath: string;
  previewUrl: string;
  capturedAt: string;
  source: 'placeholder_capture' | 'device_upload';
  fileName: string;
}

export type ToolReadinessState = Record<ToolId, boolean>;

export interface Step1IntakeState {
  vehicle: VehicleIntakeData;
  vinPhoto: VinOdometerPhoto | null;
  tools: ToolReadinessState;
  baselineVoltageV: string;
}

export interface VoltageAssessment {
  status: 'empty' | 'invalid' | 'critical_low' | 'low' | 'healthy' | 'high';
  label: string;
  detail: string;
  numericValue: number | null;
}

export interface MissingRequirement {
  id: string;
  label: string;
  section: 'vehicle' | 'photo' | 'tools' | 'voltage';
}

export interface Step1ValidationSummary {
  isReady: boolean;
  vehicleFieldsCompleted: number;
  vehicleFieldsTotal: number;
  toolsCompleted: number;
  toolsTotal: number;
  hasPhoto: boolean;
  hasValidVoltage: boolean;
  missingRequirements: MissingRequirement[];
  voltageAssessment: VoltageAssessment;
}

export type PanelGroupId =
  | 'front'
  | 'left_side'
  | 'rear'
  | 'right_side'
  | 'roof_interior'
  | 'powertrain_underbody';

export type PanelStatus = 'Pending' | 'Clean' | 'Flagged';

export type DefectType =
  | 'Dent'
  | 'Scratch'
  | 'Paint Blemish / Repaint'
  | 'Chip / Crack'
  | 'Panel Gap'
  | 'Underbody / Battery Scrape';

export type DefectSeverity = 'Minor' | 'Moderate' | 'Major';

export interface PanelDefinition {
  id: string;
  order: number;
  group: PanelGroupId;
  defaultLabel: string;
  evLabel?: string;
  amtLabel?: string;
  framingGuidance: string;
  evFramingGuidance?: string;
  amtFramingGuidance?: string;
  sampleImageKey: 'front' | 'side' | 'rear' | 'underbody' | 'cockpit_ice' | 'cockpit_ev';
  quickTags?: string[];
}

export interface PanelPhotoCapture {
  id: string;
  localPath: string;
  fileName: string;
  previewUrl: string;
  capturedAt: string;
  source: 'camera_capture' | 'device_upload';
}

export interface PanelVideoCapture {
  id: string;
  localPath: string;
  fileName: string;
  durationSec: number;
  capturedAt: string;
  posterUrl: string;
}

export interface ImperfectionPin {
  id: string;
  photoId: string;
  pinNumber: number;
  nx: number; // Normalized X coordinate (0.0000 to 1.0000)
  ny: number; // Normalized Y coordinate (0.0000 to 1.0000)
  defectType: DefectType;
  severity: DefectSeverity;
  note: string;
  createdAt: string;
}

export interface PanelInspectionRecord {
  panelId: string;
  markedClean: boolean;
  photos: PanelPhotoCapture[];
  videos: PanelVideoCapture[];
  imperfections: ImperfectionPin[];
}

export type Step2PanelsState = Record<string, PanelInspectionRecord>;

export type PaintStatus =
  | 'Pending'
  | 'Factory'
  | 'Thin Clearcoat'
  | 'Thick / Polish'
  | 'Repaint / Filler Alert';

export interface PaintPanelReading {
  panelId: string;
  top: string;
  mid: string;
  low: string;
}

export type TyrePositionId = 'FL' | 'FR' | 'RL' | 'RR' | 'Spare';

export type SidewallCondition = 'OK' | 'Bulge' | 'Cut';

export interface TyreConditionReading {
  position: TyrePositionId;
  innerMm: string;
  centerMm: string;
  outerMm: string;
  dotCode: string;
  pressurePsi: string;
  sidewall: SidewallCondition;
  notEquipped?: boolean;
}

export type DtcStatus = 'Active' | 'Pending' | 'Stored';

export interface ObdDtcEntry {
  id: string;
  code: string;
  module: string;
  status: DtcStatus;
  note: string;
}

export interface BatteryObdState {
  restingVoltageV: string;
  loadSohPercent: string;
  chargingVoltageV: string;
  zeroDtcsFound: boolean;
  dtcs: ObdDtcEntry[];
}

export interface Step3MetersState {
  paint: Record<string, PaintPanelReading>;
  tyres: Record<TyrePositionId, TyreConditionReading>;
  batteryObd: BatteryObdState;
}

export type DrivingPromptId =
  | 'straight_acceleration'
  | 'speed_breakers'
  | 'full_lock_turns'
  | 'braking_test';

export type AcousticEventLabel =
  | 'Suspension Clunk / Knock'
  | 'Steering Creak / Play'
  | 'Brake Squeal / Grind'
  | 'Cabin Rattle'
  | 'Motor / Gear / Engine Whine';

export interface AcousticEvent {
  id: string;
  timestampSeconds: number;
  label: AcousticEventLabel;
  note: string;
}

export interface Step4RoadTrialState {
  prompts: Record<DrivingPromptId, boolean>;
  durationSeconds: number;
  waveformBars: number[];
  events: AcousticEvent[];
  audioFilePath: string | null;
}

export type InspectionSegmentId = 'paint_panels' | 'electricals' | 'mechanical';

export type ExteriorSideId = 'left' | 'right' | 'front' | 'rear';

export interface ExteriorSidePhoto {
  localPath: string;
  fileName: string;
  previewUrl: string;
  capturedAt: string;
  source: 'camera_capture' | 'device_upload';
}

export interface ExteriorSideRecord {
  side: ExteriorSideId;
  photo: ExteriorSidePhoto | null;
  hasColourMismatch: boolean;
  mismatchNote: string;
}

export type CheckStatus = 'Pending' | 'OK' | 'Issue' | 'N/A';

export interface OrvmDirections {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

export interface ElectricalCheckRecord {
  id: string;
  status: CheckStatus;
  note: string;
  directions?: OrvmDirections;
}

export type FluidLevelStatus = 'Pending' | 'Normal' | 'Low' | 'Abnormal' | 'N/A';

export interface FluidCheckRecord {
  id: string;
  level: FluidLevelStatus;
  leakNoted: boolean;
  note: string;
}

export interface MechanicalCheckRecord {
  id: string;
  status: CheckStatus;
  conditionTag: string;
  note: string;
}

export interface InspectionSegmentsState {
  sides: Record<ExteriorSideId, ExteriorSideRecord>;
  electricals: Record<string, ElectricalCheckRecord>;
  fluids: Record<string, FluidCheckRecord>;
  mechanical: Record<string, MechanicalCheckRecord>;
}



