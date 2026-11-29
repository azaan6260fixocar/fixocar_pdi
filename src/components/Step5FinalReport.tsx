import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BatteryCharging,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Pencil,
  Share2,
  ShieldAlert,
  Volume2,
  X,
} from 'lucide-react';
import {
  InspectionSegmentsState,
  Step1IntakeState,
  Step2PanelsState,
  Step3MetersState,
  Step4RoadTrialState,
} from '../types/pdi';
import {
  ELECTRICAL_CHECK_ITEMS,
  EXTERIOR_SIDES,
  getElectricalLabel,
  getFluidItemsForPowertrain,
  getFluidLabel,
  getMechanicalItemsForPowertrain,
  isElectricalFlagged,
  isFluidFlagged,
} from '../data/segmentsConfig';
import {
  buildUnifiedMlExportPayload,
  buildWhatsAppSummaryText,
  evaluateFinalPdiReport,
} from '../data/reportEngine';
import {
  getPanelLabel,
  TWENTY_TWO_PANELS,
} from '../data/panelsConfig';
import {
  analyzePaintPanel,
  analyzeTyreReading,
  METAL_BODY_PANELS,
  TYRE_POSITIONS,
} from '../data/metersConfig';
import {
  formatRoadTimestamp,
  getAcousticTagMeta,
  ROAD_TRIAL_PROMPTS,
} from '../data/roadTrialConfig';
import { TOOL_CHECKLIST_ITEMS } from '../data/pdiConfig';
import {
  APP_BUILD_METADATA,
  getEnvBadgeClasses,
  TechnicianProfile,
} from '../config/appConfig';
import { ActiveStep } from './TopBar';

interface Step5FinalReportProps {
  intakeState: Step1IntakeState;
  panelsState: Step2PanelsState;
  segmentsState: InspectionSegmentsState;
  metersState: Step3MetersState;
  roadTrialState: Step4RoadTrialState;
  technicianProfile: TechnicianProfile;
  onJumpToStep?: (step: ActiveStep) => void;
  onOpenTechnicianSettings?: () => void;
  isCustomerView?: boolean;
}

export function Step5FinalReport({
  intakeState,
  panelsState,
  segmentsState,
  metersState,
  roadTrialState,
  technicianProfile,
  onJumpToStep,
  onOpenTechnicianSettings,
  isCustomerView = false,
}: Step5FinalReportProps) {
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [mlModalOpen, setMlModalOpen] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [shareStatusNote, setShareStatusNote] = useState<string | null>(null);
  const [lightboxMedia, setLightboxMedia] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const evaluation = useMemo(
    () =>
      evaluateFinalPdiReport(
        intakeState,
        panelsState,
        metersState,
        roadTrialState,
        segmentsState
      ),
    [intakeState, panelsState, metersState, roadTrialState, segmentsState]
  );

  const whatsappSummaryText = useMemo(
    () =>
      buildWhatsAppSummaryText(
        intakeState,
        panelsState,
        metersState,
        roadTrialState,
        evaluation,
        technicianProfile,
        segmentsState
      ),
    [
      intakeState,
      panelsState,
      metersState,
      roadTrialState,
      evaluation,
      technicianProfile,
      segmentsState,
    ]
  );

  const mlJsonString = useMemo(
    () =>
      JSON.stringify(
        buildUnifiedMlExportPayload(
          intakeState,
          panelsState,
          metersState,
          roadTrialState,
          evaluation,
          technicianProfile,
          segmentsState
        ),
        null,
        2
      ),
    [
      intakeState,
      panelsState,
      metersState,
      roadTrialState,
      evaluation,
      technicianProfile,
      segmentsState,
    ]
  );

  const capturedPanelsForReport = useMemo(() => {
    return TWENTY_TWO_PANELS.map((panel) => ({
      panel,
      label: getPanelLabel(panel, intakeState.vehicle.powertrain),
      record: panelsState[panel.id],
    })).filter(
      (entry) =>
        entry.record &&
        (entry.record.imperfections.length > 0 || entry.record.photos.length > 0)
    );
  }, [panelsState, intakeState.vehicle.powertrain]);

  const sortedAcousticEvents = useMemo(
    () =>
      [...roadTrialState.events].sort(
        (a, b) => a.timestampSeconds - b.timestampSeconds
      ),
    [roadTrialState.events]
  );

  const handleCopySummary = async (openModalAfter = false) => {
    try {
      await navigator.clipboard.writeText(whatsappSummaryText);
      setCopiedSummary(true);
      setShareStatusNote('WhatsApp-ready summary copied to clipboard.');
      window.setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      setShareStatusNote('Select and copy the formatted summary below.');
    }
    if (openModalAfter) {
      setShareModalOpen(true);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `BayCheck PDI Report — ${intakeState.vehicle.make} ${intakeState.vehicle.model}`,
          text: whatsappSummaryText,
        });
        setShareStatusNote('Shared via system share sheet.');
      } catch {
        // User cancelled share sheet
      }
    } else {
      await handleCopySummary(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(mlJsonString);
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([mlJsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const vinSlug = intakeState.vehicle.vinNumber.trim() || 'VEHICLE';
    link.href = url;
    link.download = `baycheck_pdi_ml_dataset_${vinSlug}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // SVG progress ring geometry
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (evaluation.score / 100) * circumference;

  const verdictStyle =
    evaluation.verdictTone === 'emerald'
      ? {
          ringStroke: '#15803D',
          badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          scoreText: 'text-emerald-800',
          Icon: CheckCircle2,
        }
      : evaluation.verdictTone === 'amber'
        ? {
            ringStroke: '#B45309',
            badge: 'bg-amber-50 text-amber-900 border-amber-200',
            scoreText: 'text-amber-800',
            Icon: AlertTriangle,
          }
        : {
            ringStroke: '#B91C1C',
            badge: 'bg-red-50 text-red-800 border-red-200',
            scoreText: 'text-red-800',
            Icon: ShieldAlert,
          };

  const VerdictIcon = verdictStyle.Icon;

  const effectiveRestingV =
    metersState.batteryObd.restingVoltageV.trim() ||
    intakeState.baselineVoltageV.trim() ||
    '—';

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 space-y-6">
      {/* Top Report Header & Primary Sharing / ML Export Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Step 5 of 5</span>
            {intakeState.vehicle.pdiId && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-slate-800">
                  {intakeState.vehicle.pdiId}
                </span>
              </>
            )}
            {intakeState.vehicle.customerId && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-600">
                  {intakeState.vehicle.customerId}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-600">
              {intakeState.vehicle.vinNumber}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
            Final Pre-Delivery Inspection Report
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {intakeState.vehicle.make} {intakeState.vehicle.model}{' '}
            {intakeState.vehicle.variant} · {intakeState.vehicle.color} ·{' '}
            <span className="font-mono">{intakeState.vehicle.powertrain}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!isCustomerView && onJumpToStep && (
            <button
              type="button"
              onClick={() => onJumpToStep(4)}
              className="min-h-[42px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Step 4 Audio</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMlModalOpen(true)}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Export ML JSON</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopySummary(true)}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
          >
            <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Copy / Share Report Summary</span>
          </button>
        </div>
      </div>

      {/* 1. Executive Verdict & Health Score Breakdown */}
      <section
        aria-labelledby="executive-verdict-heading"
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 lg:p-7"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Health Score Ring + Verdict Badge */}
          <div className="lg:col-span-7 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg
                className="w-28 h-28 -rotate-90"
                viewBox="0 0 104 104"
                aria-hidden="true"
              >
                <circle
                  cx="52"
                  cy="52"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="8"
                />
                <circle
                  cx="52"
                  cy="52"
                  r={radius}
                  fill="none"
                  stroke={verdictStyle.ringStroke}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  className={`font-mono text-2xl font-bold tabular-nums leading-none ${verdictStyle.scoreText}`}
                >
                  {evaluation.score}
                </span>
                <span className="text-[11px] font-mono text-slate-400 mt-0.5">
                  / 100
                </span>
              </div>
            </div>

            <div className="min-w-0 space-y-2">
              <div className="text-xs font-medium text-slate-500">
                Executive Verdict &amp; PDI Health Score
              </div>
              <div>
                <span
                  id="executive-verdict-heading"
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm sm:text-base font-bold ${verdictStyle.badge}`}
                >
                  <VerdictIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{evaluation.verdict}</span>
                </span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                {evaluation.verdictSummary}
              </p>
            </div>
          </div>

          {/* 5-Category Quick Breakdown */}
          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-slate-200 pt-5 lg:pt-0 lg:pl-6">
            <div className="text-xs font-semibold text-slate-500 mb-3">
              Inspection Domain Summary
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div>
                <dt className="text-slate-500">22 Panels</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {evaluation.counts.panelsClean} Clean ·{' '}
                  <span
                    className={
                      evaluation.counts.panelsFlagged > 0 ? 'text-red-700' : ''
                    }
                  >
                    {evaluation.counts.panelsFlagged} Flagged
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Paint Thickness</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {evaluation.counts.paintLogged}/11 ·{' '}
                  <span
                    className={
                      evaluation.counts.paintAlerts > 0 ? 'text-red-700' : ''
                    }
                  >
                    {evaluation.counts.paintAlerts} Alerts
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Tyres (5-Position)</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {evaluation.counts.tyresLogged}/5 ·{' '}
                  <span
                    className={
                      evaluation.counts.tyresFlagged > 0 ? 'text-red-700' : ''
                    }
                  >
                    {evaluation.counts.tyresFlagged} Flagged
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Battery &amp; OBD2</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {effectiveRestingV}V ·{' '}
                  {metersState.batteryObd.zeroDtcsFound
                    ? '0 DTCs'
                    : `${evaluation.counts.totalDtcs} DTCs`}
                </dd>
              </div>
              <div className="col-span-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                <dt className="text-slate-500">Road Trial Audio</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900">
                  {evaluation.counts.promptsCompleted}/4 maneuvers ·{' '}
                  {evaluation.counts.acousticEvents} acoustic{' '}
                  {evaluation.counts.acousticEvents === 1 ? 'marker' : 'markers'}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Auditable Deductions Ledger */}
        <div className="mt-6 pt-5 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-xs font-semibold text-slate-700">
              Score Deductions &amp; Flagged Anomalies
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {evaluation.deductions.length}{' '}
              {evaluation.deductions.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          {evaluation.deductions.length === 0 ? (
            <p className="text-sm text-emerald-800 font-medium">
              Zero deductions logged across exterior panels, paint thickness, tyres, electrical/OBD diagnostics, and road trial.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {evaluation.deductions.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                    <span className="text-xs font-semibold text-slate-500 w-24 shrink-0">
                      {item.category}
                    </span>
                    <span className="text-slate-900">{item.summary}</span>
                    {item.isMajorTrigger && (
                      <span className="text-xs font-semibold text-red-700">
                        · Delivery Hold Trigger
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-red-700 whitespace-nowrap shrink-0">
                    -{item.points} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. Vehicle & Tools Section */}
      <section
        aria-labelledby="report-vehicle-heading"
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2
              id="report-vehicle-heading"
              className="text-base font-semibold text-slate-900"
            >
              {isCustomerView ? '01. Vehicle Identity' : '01. Vehicle Identity & Diagnostic Tools'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isCustomerView
                ? 'Customer details, dealership bay, and VIN/odometer verification photo.'
                : 'Customer details, dealership bay, VIN/odometer verification photo, and calibrated tool kit.'}
            </p>
          </div>
          {!isCustomerView && onJumpToStep && (
            <button
              type="button"
              onClick={() => onJumpToStep(1)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit Step 1</span>
            </button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* VIN / Odometer Thumbnail */}
          <div className="lg:col-span-4 space-y-2">
            {intakeState.vinPhoto ? (
              <>
                <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
                  <img
                    src={intakeState.vinPhoto.previewUrl}
                    alt="VIN and odometer verification photo"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="font-mono text-[11px] text-slate-500 break-all">
                  {intakeState.vinPhoto.localPath}
                </p>
              </>
            ) : (
              <div className="aspect-[4/3] rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-xs text-slate-500">
                No VIN/Odometer photo attached
              </div>
            )}
          </div>

          {/* Vehicle Metadata */}
          <div className={isCustomerView ? 'lg:col-span-8' : 'lg:col-span-5'}>
            <dl className="divide-y divide-slate-100 text-sm">
              {intakeState.vehicle.pdiId && (
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-slate-500">PDI ID / Customer ID</dt>
                  <dd className="font-mono font-semibold text-slate-900 text-right">
                    {intakeState.vehicle.pdiId} · {intakeState.vehicle.customerId || '—'}
                  </dd>
                </div>
              )}
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-slate-500">Customer</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {intakeState.vehicle.customerName}
                </dd>
              </div>
              {intakeState.vehicle.customerEmail && (
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-slate-500">Email ID</dt>
                  <dd className="text-slate-900 text-right break-all">
                    {intakeState.vehicle.customerEmail}
                  </dd>
                </div>
              )}
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-slate-500">Phone / WhatsApp</dt>
                <dd className="font-mono tabular-nums text-slate-900 text-right">
                  {intakeState.vehicle.whatsappNumber}
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-slate-500">Location</dt>
                <dd className="text-slate-900 text-right">
                  {intakeState.vehicle.inspectionLocation}
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-slate-500">Vehicle</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {intakeState.vehicle.make} {intakeState.vehicle.model}{' '}
                  {intakeState.vehicle.variant}
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-slate-500">Color &amp; Powertrain</dt>
                <dd className="text-slate-900 text-right">
                  {intakeState.vehicle.color} ·{' '}
                  <span className="font-mono font-semibold text-blue-700">
                    {intakeState.vehicle.powertrain}
                  </span>
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-slate-500">VIN / Odometer</dt>
                <dd className="font-mono tabular-nums text-slate-900 text-right">
                  {intakeState.vehicle.vinNumber} · {intakeState.vehicle.odometerKm} km
                </dd>
              </div>
            </dl>
          </div>

          {/* Verified Tools List (Hidden in Customer View) */}
          {!isCustomerView && (
            <div className="lg:col-span-3 lg:border-l lg:border-slate-200 lg:pl-5">
              <div className="text-xs font-semibold text-slate-700 mb-2.5">
                Verified Tool Kit
              </div>
              <ul className="space-y-2 text-xs">
                {TOOL_CHECKLIST_ITEMS.map((tool) => {
                  const ready = Boolean(intakeState.tools[tool.id]);
                  return (
                    <li
                      key={tool.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="text-slate-700">{tool.name}</span>
                      <span
                        className={`font-medium shrink-0 ${
                          ready ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {ready ? 'Ready' : 'Pending'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* 3. Panel Photos & Defect Pins Section */}
      <section
        aria-labelledby="report-panels-heading"
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2
              id="report-panels-heading"
              className="text-base font-semibold text-slate-900"
            >
              02. Panel Photos &amp; Tagged Defect Pins
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              {evaluation.counts.panelsClean} Clean ·{' '}
              {evaluation.counts.panelsFlagged} Flagged ·{' '}
              {evaluation.counts.panelsPending} Pending ·{' '}
              {evaluation.counts.totalPanelPhotos} Photos ·{' '}
              {evaluation.counts.totalPanelVideos} Clips ·{' '}
              {evaluation.counts.totalDefectPins} Defect Pins
            </p>
          </div>
          {!isCustomerView && onJumpToStep && (
            <button
              type="button"
              onClick={() => onJumpToStep(2)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit Step 2</span>
            </button>
          )}
        </div>

        {capturedPanelsForReport.length === 0 ? (
          <p className="py-6 text-sm text-slate-500">
            No panel photos or defect pins captured yet. Use Step 2 or Quick Fill Sample Data to populate panel captures.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            {capturedPanelsForReport.map(({ panel, label, record }) => {
              const primaryPhoto = record.photos[0] ?? null;
              const pinsOnPrimary = primaryPhoto
                ? record.imperfections.filter((p) => p.photoId === primaryPhoto.id)
                : [];
              const isFlagged = record.imperfections.length > 0;

              return (
                <div
                  key={panel.id}
                  className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50/40"
                >
                  <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-xs text-slate-400 mr-2">
                        {String(panel.order).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {label}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap ${
                        isFlagged
                          ? 'bg-red-50 text-red-800 border-red-200'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      {isFlagged
                        ? `Flagged (${record.imperfections.length})`
                        : 'Clean'}
                    </span>
                  </div>

                  {primaryPhoto && (
                    <div className="relative aspect-[4/3] bg-slate-900">
                      <img
                        src={primaryPhoto.previewUrl}
                        alt={`Captured panel frame for ${label}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {pinsOnPrimary.map((pin) => (
                        <span
                          key={pin.id}
                          style={{
                            left: `${pin.nx * 100}%`,
                            top: `${pin.ny * 100}%`,
                          }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full ring-2 ring-white shadow font-mono text-[11px] font-bold text-white flex items-center justify-center ${
                            pin.severity === 'Major'
                              ? 'bg-red-600'
                              : pin.severity === 'Moderate'
                                ? 'bg-amber-600'
                                : 'bg-blue-700'
                          }`}
                        >
                          {pin.pinNumber}
                        </span>
                      ))}
                      {record.videos.length > 0 && (
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white font-mono text-[10px] font-semibold">
                          Walk-around {record.videos[0].durationSec}s
                        </span>
                      )}
                    </div>
                  )}

                  <div className="p-4">
                    {record.imperfections.length === 0 ? (
                      <p className="text-xs text-emerald-800 font-medium">
                        No imperfections marked · {record.photos.length} photo(s)
                        {record.videos.length > 0
                          ? ` · ${record.videos.length} clip(s)`
                          : ''}
                      </p>
                    ) : (
                      <ul className="space-y-3">
                        {record.imperfections.map((pin) => (
                          <li
                            key={pin.id}
                            className="text-xs leading-relaxed flex items-start justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-sm"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className="font-mono font-bold text-slate-900">
                                  Pin #{pin.pinNumber}
                                </span>
                                <span className="font-semibold text-slate-900">
                                  {pin.defectType}
                                </span>
                                <span className="text-slate-400">·</span>
                                <span
                                  className={`font-semibold ${
                                    pin.severity === 'Major'
                                      ? 'text-red-700'
                                      : pin.severity === 'Moderate'
                                        ? 'text-amber-700'
                                        : 'text-slate-700'
                                  }`}
                                >
                                  {pin.severity}
                                </span>
                                <span className="text-slate-400">·</span>
                                <span className="font-mono text-[11px] text-slate-500">
                                  ({pin.nx.toFixed(3)}, {pin.ny.toFixed(3)})
                                </span>
                              </div>
                              {pin.note && (
                                <p className="text-slate-600 mt-1">{pin.note}</p>
                              )}
                            </div>
                            {primaryPhoto && (
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxMedia({
                                    url: primaryPhoto.previewUrl,
                                    title: `${label} — Pin #${pin.pinNumber} (${pin.defectType})`,
                                  })
                                }
                                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                              >
                                <svg
                                  className="w-3.5 h-3.5 shrink-0"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                  aria-hidden="true"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                                  />
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                                  />
                                </svg>
                                <span>View Photo</span>
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3B. 4-Side Exterior Colour Mismatch, Outer Electricals & Mechanical/Fluids Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 4-Side Colour Mismatch & Outer Electricals */}
        <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                02B. 4-Side Colour Match &amp; Outer Electricals
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                {EXTERIOR_SIDES.filter((s) => Boolean(segmentsState.sides[s.id]?.photo)).length}/4 sides ·{' '}
                {evaluation.counts.colourMismatches} colour mismatch ·{' '}
                {evaluation.counts.electricalIssues} electrical issues
              </p>
            </div>
            {!isCustomerView && onJumpToStep && (
              <button
                type="button"
                onClick={() => onJumpToStep(2)}
                className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-50 cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {EXTERIOR_SIDES.map((s) => {
              const rec = segmentsState.sides[s.id];
              return (
                <div
                  key={s.id}
                  className={`rounded-lg border p-2 text-xs ${
                    rec?.hasColourMismatch
                      ? 'border-red-300 bg-red-50/50'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="font-semibold text-slate-900">{s.shortLabel}</div>
                  <div
                    className={`mt-0.5 font-medium ${
                      rec?.hasColourMismatch
                        ? 'text-red-700'
                        : rec?.photo
                          ? 'text-emerald-700'
                          : 'text-slate-400'
                    }`}
                  >
                    {rec?.hasColourMismatch
                      ? 'Colour Mismatch'
                      : rec?.photo
                        ? 'Match OK'
                        : 'Pending'}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-700 mb-2">
              Flagged Outer Electricals &amp; Controls
            </div>
            {evaluation.counts.electricalIssues === 0 ? (
              <p className="text-xs text-emerald-800 font-medium">
                No issues flagged across lights, horn, ORVMs, sensors, infotainment, windows, central locks, or body openers.
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {ELECTRICAL_CHECK_ITEMS.filter((item) =>
                  isElectricalFlagged(segmentsState.electricals[item.id])
                ).map((item) => {
                  const rec = segmentsState.electricals[item.id];
                  return (
                    <li key={item.id} className="text-red-800">
                      <span className="font-semibold">
                        {getElectricalLabel(item, intakeState.vehicle.powertrain)}
                      </span>
                      {rec?.note ? ` — ${rec.note}` : ''}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Powertrain-Adaptive Mechanical / EV Drivetrain, Fluids & Common Chassis */}
        <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {intakeState.vehicle.powertrain === 'EV'
                  ? '02C. EV Drivetrain, Thermal Fluids & Common Chassis'
                  : '02C. Mechanical, Fluid Levels, Leaks & Chassis'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                {evaluation.counts.fluidIssues} fluid/leak alerts ·{' '}
                {evaluation.counts.mechanicalIssues} mechanical issues
              </p>
            </div>
            {!isCustomerView && onJumpToStep && (
              <button
                type="button"
                onClick={() => onJumpToStep(2)}
                className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-50 cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {getFluidItemsForPowertrain(intakeState.vehicle.powertrain).map((f) => {
              const rec = segmentsState.fluids[f.id];
              const flagged = isFluidFlagged(rec);
              return (
                <div
                  key={f.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                    flagged
                      ? 'border-red-200 bg-red-50/40'
                      : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <span className="text-slate-700 truncate">
                    {getFluidLabel(f, intakeState.vehicle.powertrain)}
                  </span>
                  <span
                    className={`font-semibold shrink-0 ${
                      rec?.leakNoted
                        ? 'text-red-700'
                        : rec?.level === 'Low' || rec?.level === 'Abnormal'
                          ? 'text-amber-700'
                          : rec?.level === 'Normal'
                            ? 'text-emerald-700'
                            : 'text-slate-400'
                    }`}
                  >
                    {rec?.level ?? 'Pending'}
                    {rec?.leakNoted ? ' · LEAK' : ''}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-700 mb-2">
              {intakeState.vehicle.powertrain === 'EV'
                ? 'EV High-Voltage, Suspension, Steering & Brakes Observations'
                : 'Engine, NVH, Clutch, Gearbox, Suspension & Brakes Observations'}
            </div>
            <ul className="space-y-1.5 text-xs">
              {getMechanicalItemsForPowertrain(intakeState.vehicle.powertrain).map((m) => {
                const rec = segmentsState.mechanical[m.id];
                if (!rec || (rec.status === 'Pending' && !rec.conditionTag && !rec.note)) {
                  return null;
                }
                return (
                  <li
                    key={m.id}
                    className={
                      rec.status === 'Issue' ? 'text-red-800' : 'text-slate-700'
                    }
                  >
                    <span className="font-semibold">{m.label}:</span>{' '}
                    {rec.conditionTag || rec.status}
                    {rec.note ? ` — ${rec.note}` : ''}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </div>

      {/* 4. Paint Thickness & Tyre Condition Readings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Paint Readings Table */}
        <section
          aria-labelledby="report-paint-heading"
          className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h2
                id="report-paint-heading"
                className="text-base font-semibold text-slate-900"
              >
                03. Paint Thickness Readings (µm)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {evaluation.counts.paintLogged}/11 metal panels measured
              </p>
            </div>
            {!isCustomerView && onJumpToStep && (
              <button
                type="button"
                onClick={() => onJumpToStep(3)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit Step 3</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 pl-5 pr-2 font-semibold">Panel</th>
                  <th className="py-2.5 px-2 font-semibold text-right">
                    T / M / L
                  </th>
                  <th className="py-2.5 px-2 font-semibold text-right">Mean</th>
                  <th className="py-2.5 pl-2 pr-5 font-semibold text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {METAL_BODY_PANELS.map((panel) => {
                  const r = metersState.paint[panel.id];
                  const a = analyzePaintPanel(r);
                  return (
                    <tr
                      key={panel.id}
                      className={
                        a.status === 'Repaint / Filler Alert'
                          ? 'bg-red-50/40'
                          : undefined
                      }
                    >
                      <td className="py-2.5 pl-5 pr-2 font-medium text-slate-900 whitespace-nowrap">
                        {panel.label}
                      </td>
                      <td className="py-2.5 px-2 font-mono tabular-nums text-slate-600 text-right whitespace-nowrap">
                        {r?.top || '—'} / {r?.mid || '—'} / {r?.low || '—'}
                      </td>
                      <td className="py-2.5 px-2 font-mono tabular-nums font-semibold text-slate-900 text-right whitespace-nowrap">
                        {a.mean !== null ? `${a.mean} µm` : '—'}
                      </td>
                      <td className="py-2.5 pl-2 pr-5 text-right whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            a.status === 'Factory'
                              ? 'text-emerald-700'
                              : a.status === 'Repaint / Filler Alert'
                                ? 'text-red-700'
                                : a.status === 'Pending'
                                  ? 'text-slate-400 font-normal'
                                  : 'text-amber-700'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Tyre Readings Table */}
        <section
          aria-labelledby="report-tyres-heading"
          className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h2
                id="report-tyres-heading"
                className="text-base font-semibold text-slate-900"
              >
                04. Tyre Tread &amp; Condition Matrix
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {evaluation.counts.tyresLogged}/5 positions logged ·{' '}
                {evaluation.counts.tyresFlagged} flagged
              </p>
            </div>
            {!isCustomerView && onJumpToStep && (
              <button
                type="button"
                onClick={() => onJumpToStep(3)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit Step 3</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 pl-5 pr-2 font-semibold">Pos</th>
                  <th className="py-2.5 px-2 font-semibold text-right">
                    In / Ctr / Out (mm)
                  </th>
                  <th className="py-2.5 px-2 font-semibold text-right">DOT</th>
                  <th className="py-2.5 px-2 font-semibold text-right">PSI</th>
                  <th className="py-2.5 pl-2 pr-5 font-semibold text-right">
                    Sidewall / Flag
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {TYRE_POSITIONS.map((pos) => {
                  const r = metersState.tyres[pos.id];
                  const a = analyzeTyreReading(r);

                  return (
                    <tr
                      key={pos.id}
                      className={a.isFlagged ? 'bg-red-50/40' : undefined}
                    >
                      <td className="py-3 pl-5 pr-2 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {pos.id}
                      </td>
                      {r?.notEquipped ? (
                        <td
                          colSpan={4}
                          className="py-3 pl-2 pr-5 text-slate-500 text-right"
                        >
                          Not equipped (Mobility repair kit)
                        </td>
                      ) : (
                        <>
                          <td className="py-3 px-2 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                            {r?.innerMm || '—'} / {r?.centerMm || '—'} /{' '}
                            {r?.outerMm || '—'}
                          </td>
                          <td className="py-3 px-2 font-mono tabular-nums text-right text-slate-600 whitespace-nowrap">
                            {r?.dotCode || '—'}
                          </td>
                          <td className="py-3 px-2 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                            {r?.pressurePsi || '—'}
                          </td>
                          <td className="py-3 pl-2 pr-5 text-right whitespace-nowrap">
                            {a.isFlagged ? (
                              <span className="font-semibold text-red-700">
                                {[
                                  a.lowTreadFlag ? '<3.0mm' : null,
                                  a.sidewallFlag ? r.sidewall : null,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            ) : (
                              <span className="font-semibold text-emerald-700">
                                {r?.sidewall ?? 'OK'}
                              </span>
                            )}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* 5. Battery / OBD & Road Trial Acoustic Markers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Battery & OBD */}
        <section
          aria-labelledby="report-obd-heading"
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200">
            <h2
              id="report-obd-heading"
              className="text-base font-semibold text-slate-900 inline-flex items-center gap-2"
            >
              <BatteryCharging className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>05. Battery &amp; OBD2 Scan</span>
            </h2>
            {!isCustomerView && onJumpToStep && (
              <button
                type="button"
                onClick={() => onJumpToStep(3)}
                className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-50 cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>

          <dl className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <dt className="text-[11px] text-slate-500">Resting</dt>
              <dd className="font-mono text-base font-bold tabular-nums text-slate-900 mt-1">
                {effectiveRestingV}
                {effectiveRestingV !== '—' ? ' V' : ''}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <dt className="text-[11px] text-slate-500">Load / SOH</dt>
              <dd className="font-mono text-base font-bold tabular-nums text-slate-900 mt-1">
                {metersState.batteryObd.loadSohPercent
                  ? `${metersState.batteryObd.loadSohPercent}%`
                  : '—'}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <dt className="text-[11px] text-slate-500">
                {intakeState.vehicle.powertrain === 'EV' ? 'DC-DC' : 'Charging'}
              </dt>
              <dd className="font-mono text-base font-bold tabular-nums text-slate-900 mt-1">
                {metersState.batteryObd.chargingVoltageV
                  ? `${metersState.batteryObd.chargingVoltageV} V`
                  : '—'}
              </dd>
            </div>
          </dl>

          <div className="pt-2 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-700 mb-2">
              OBD2 Fault Code Summary
            </div>
            {metersState.batteryObd.zeroDtcsFound ? (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 inline-flex items-center gap-2 w-full">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>0 DTCs Found — Full-System Scan Verified Clean</span>
              </div>
            ) : metersState.batteryObd.dtcs.length === 0 ? (
              <p className="text-xs text-slate-500">
                No OBD2 fault codes recorded.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {metersState.batteryObd.dtcs.map((dtc) => (
                  <div key={dtc.id} className="py-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900">
                        {dtc.code}
                      </span>
                      <span className="text-slate-600">{dtc.module}</span>
                      <span className="text-slate-300">·</span>
                      <span
                        className={`font-semibold ${
                          dtc.status === 'Active'
                            ? 'text-red-700'
                            : dtc.status === 'Pending'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                        }`}
                      >
                        {dtc.status}
                      </span>
                    </div>
                    {dtc.note && (
                      <p className="text-slate-500 mt-0.5">{dtc.note}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Road Trial Acoustic Markers */}
        <section
          aria-labelledby="report-road-heading"
          className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200">
            <div>
              <h2
                id="report-road-heading"
                className="text-base font-semibold text-slate-900 inline-flex items-center gap-2"
              >
                <Volume2 className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <span>06. Road Trial Acoustic Markers</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                {evaluation.counts.promptsCompleted}/4 maneuvers ·{' '}
                {roadTrialState.durationSeconds > 0
                  ? `${formatRoadTimestamp(roadTrialState.durationSeconds)} clip`
                  : 'No audio clip'}{' '}
                · {sortedAcousticEvents.length} markers
              </p>
            </div>
            {!isCustomerView && onJumpToStep && (
              <button
                type="button"
                onClick={() => onJumpToStep(4)}
                className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-50 cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>

          {/* Maneuvers checklist readout */}
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
            {ROAD_TRIAL_PROMPTS.map((p) => {
              const done = Boolean(roadTrialState.prompts[p.id]);
              return (
                <span
                  key={p.id}
                  className={
                    done ? 'text-emerald-800 font-medium' : 'text-slate-400'
                  }
                >
                  {done ? '✓' : '○'} {p.title}
                </span>
              );
            })}
          </div>

          {sortedAcousticEvents.length === 0 ? (
            <p className="py-3 text-xs text-slate-500">
              No acoustic anomalies tagged during road trial.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {sortedAcousticEvents.map((evt) => {
                const meta = getAcousticTagMeta(evt.label);
                return (
                  <div
                    key={evt.id}
                    className="py-2.5 flex items-start gap-3 text-xs"
                  >
                    <span className="px-2 py-1 rounded bg-slate-900 text-white font-mono font-semibold tabular-nums shrink-0">
                      {formatRoadTimestamp(evt.timestampSeconds)}
                    </span>
                    <div className="min-w-0">
                      <span
                        className={`inline-block px-2 py-0.5 rounded border font-semibold ${meta.badgeClasses}`}
                      >
                        {evt.label}
                      </span>
                      {evt.note && (
                        <p className="text-slate-600 mt-1 leading-relaxed">
                          {evt.note}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Report Build Provenance Footer */}
      <footer className="rounded-2xl bg-white border border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-semibold text-slate-900">
            {APP_BUILD_METADATA.appName}
          </span>
          <span className="font-mono tabular-nums text-slate-700">
            v{APP_BUILD_METADATA.fullVersion}
          </span>
          <span
            className={`px-2 py-0.5 rounded border font-mono text-[11px] font-semibold ${getEnvBadgeClasses(
              APP_BUILD_METADATA.envBadgeLabel
            )}`}
          >
            {APP_BUILD_METADATA.envBadgeLabel}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            Inspector:{' '}
            <strong className="font-medium text-slate-800">
              {technicianProfile.name || 'Unassigned'}
            </strong>
            {technicianProfile.inspectorId ? (
              <span className="font-mono text-slate-500">
                {' '}
                ({technicianProfile.inspectorId})
              </span>
            ) : null}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenTechnicianSettings}
          className="text-xs font-medium text-blue-700 hover:text-blue-900 underline underline-offset-2 whitespace-nowrap cursor-pointer"
        >
          Technician Profile &amp; Build Info
        </button>
      </footer>

      {/* WhatsApp / Copy & Share Summary Modal */}
      {shareModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-summary-title"
          onClick={() => setShareModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div>
                <h3
                  id="share-summary-title"
                  className="text-base font-semibold text-slate-900"
                >
                  WhatsApp-Ready Report Summary
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {shareStatusNote ??
                    'Structured plain-text report ready to paste into WhatsApp or share with the buyer.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                aria-label="Close share summary modal"
                className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 bg-slate-50">
              <pre className="text-xs font-mono text-slate-800 leading-relaxed whitespace-pre-wrap break-words bg-white border border-slate-200 rounded-xl p-4">
                {whatsappSummaryText}
              </pre>
            </div>

            <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopySummary(false)}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span>Copied to Clipboard</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy Summary</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>Share Summary</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unified ML JSON Export Modal */}
      {mlModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="final-ml-export-title"
          onClick={() => setMlModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div>
                <h3
                  id="final-ml-export-title"
                  className="text-base font-semibold text-slate-900"
                >
                  Full PDI ML Training Dataset (JSON)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Includes normalized defect coordinates (nx, ny), panel labels, paint microns, tyre matrix, OBD DTCs, and timestamped road-trial audio events.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMlModalOpen(false)}
                aria-label="Close ML JSON export modal"
                className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 bg-slate-950">
              <pre className="text-xs font-mono text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                {mlJsonString}
              </pre>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopyJson()}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {copiedJson ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span>Copied JSON</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy JSON</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download .json</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Media Modal for Customer Report */}
      {lightboxMedia && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Inspection photo viewer"
          onClick={() => setLightboxMedia(null)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                {lightboxMedia.title}
              </h3>
              <button
                type="button"
                onClick={() => setLightboxMedia(null)}
                aria-label="Close photo viewer"
                className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="relative aspect-[4/3] bg-slate-900 overflow-hidden flex items-center justify-center">
              <img
                src={lightboxMedia.url}
                alt={lightboxMedia.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
