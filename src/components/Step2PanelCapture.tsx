import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Download,
  Gauge,
  MapPin,
  Video,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  CheckStatus,
  DefectSeverity,
  DefectType,
  ExteriorSideId,
  ExteriorSidePhoto,
  FluidLevelStatus,
  InspectionSegmentId,
  InspectionSegmentsState,
  OrvmDirections,
  PanelPhotoCapture,
  PanelVideoCapture,
  Step1IntakeState,
  Step2PanelsState,
  Step3MetersState,
} from '../types/pdi';
import {
  getGroupLabel,
  getPanelLabel,
  getPanelStatus,
  PANEL_GROUPS,
  TWENTY_TWO_PANELS,
} from '../data/panelsConfig';
import {
  ELECTRICAL_CHECK_ITEMS,
  EXTERIOR_SIDES,
  getFluidItemsForPowertrain,
  getMechanicalItemsForPowertrain,
  isElectricalFlagged,
  isFluidFlagged,
  PANEL_TO_PAINT_ID,
} from '../data/segmentsConfig';
import { analyzePaintPanel } from '../data/metersConfig';
import { PanelStatusBadge } from './PanelChecklistSidebar';
import { PanelDetailCapture } from './PanelDetailCapture';
import {
  ElectricalsSegmentView,
  FourSideOverviewCard,
  MechanicalSegmentView,
} from './InspectionSegmentsPanels';

interface Step2PanelCaptureProps {
  intakeState: Step1IntakeState;
  panelsState: Step2PanelsState;
  metersState: Step3MetersState;
  segmentsState: InspectionSegmentsState;
  onBackToStep1: () => void;
  onProceedToStep3: () => void;
  onAddPhoto: (panelId: string, photo: PanelPhotoCapture) => void;
  onDeletePhoto: (panelId: string, photoId: string) => void;
  onAddVideo: (panelId: string, video: PanelVideoCapture) => void;
  onDeleteVideo: (panelId: string, videoId: string) => void;
  onToggleMarkClean: (panelId: string) => void;
  onSavePin: (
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
  ) => void;
  onDeletePin: (panelId: string, pinId: string) => void;
  onUpdatePaint: (panelId: string, zone: 'top' | 'mid' | 'low', value: string) => void;
  onCaptureSidePhoto: (side: ExteriorSideId, photo: ExteriorSidePhoto) => void;
  onRemoveSidePhoto: (side: ExteriorSideId) => void;
  onToggleColourMismatch: (side: ExteriorSideId) => void;
  onUpdateMismatchNote: (side: ExteriorSideId, note: string) => void;
  onUpdateElectricalStatus: (id: string, status: CheckStatus) => void;
  onUpdateElectricalNote: (id: string, note: string) => void;
  onToggleOrvmDirection: (id: string, axis: keyof OrvmDirections) => void;
  onMarkAllElectricalPendingOk: () => void;
  onUpdateFluidLevel: (id: string, level: FluidLevelStatus) => void;
  onToggleFluidLeak: (id: string) => void;
  onUpdateFluidNote: (id: string, note: string) => void;
  onUpdateMechanicalStatus: (id: string, status: CheckStatus) => void;
  onSelectMechanicalTag: (id: string, tag: string) => void;
  onUpdateMechanicalNote: (id: string, note: string) => void;
}

export function Step2PanelCapture({
  intakeState,
  panelsState,
  metersState,
  segmentsState,
  onBackToStep1,
  onProceedToStep3,
  onAddPhoto,
  onDeletePhoto,
  onAddVideo,
  onDeleteVideo,
  onToggleMarkClean,
  onSavePin,
  onDeletePin,
  onUpdatePaint,
  onCaptureSidePhoto,
  onRemoveSidePhoto,
  onToggleColourMismatch,
  onUpdateMismatchNote,
  onUpdateElectricalStatus,
  onUpdateElectricalNote,
  onToggleOrvmDirection,
  onMarkAllElectricalPendingOk,
  onUpdateFluidLevel,
  onToggleFluidLeak,
  onUpdateFluidNote,
  onUpdateMechanicalStatus,
  onSelectMechanicalTag,
  onUpdateMechanicalNote,
}: Step2PanelCaptureProps) {
  const [activeSegment, setActiveSegment] =
    useState<InspectionSegmentId>('paint_panels');
  // Inline accordion: clicking a panel expands it RIGHT THERE IN PLACE (no scrolling up!)
  const [expandedPanelId, setExpandedPanelId] = useState<string | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const summary = useMemo(() => {
    let clean = 0;
    let flagged = 0;
    let totalPhotos = 0;
    let totalVideos = 0;
    let totalPins = 0;

    for (const panel of TWENTY_TWO_PANELS) {
      const rec = panelsState[panel.id];
      const st = getPanelStatus(rec);
      if (st === 'Clean') clean += 1;
      if (st === 'Flagged') flagged += 1;
      totalPhotos += rec?.photos.length ?? 0;
      totalVideos += rec?.videos.length ?? 0;
      totalPins += rec?.imperfections.length ?? 0;
    }

    const colourMismatches = EXTERIOR_SIDES.filter(
      (s) => segmentsState.sides[s.id]?.hasColourMismatch
    ).length;

    const electricalChecked = ELECTRICAL_CHECK_ITEMS.filter(
      (i) => segmentsState.electricals[i.id]?.status !== 'Pending'
    ).length;
    const electricalIssues = ELECTRICAL_CHECK_ITEMS.filter((i) =>
      isElectricalFlagged(segmentsState.electricals[i.id])
    ).length;

    const activeFluids = getFluidItemsForPowertrain(intakeState.vehicle.powertrain);
    const activeMechanical = getMechanicalItemsForPowertrain(
      intakeState.vehicle.powertrain
    );

    const mechChecked =
      activeFluids.filter(
        (f) => segmentsState.fluids[f.id]?.level !== 'Pending'
      ).length +
      activeMechanical.filter(
        (m) => segmentsState.mechanical[m.id]?.status !== 'Pending'
      ).length;
    const mechIssues =
      activeFluids.filter((f) =>
        isFluidFlagged(segmentsState.fluids[f.id])
      ).length +
      activeMechanical.filter(
        (m) => segmentsState.mechanical[m.id]?.status === 'Issue'
      ).length;

    return {
      inspected: clean + flagged,
      clean,
      flagged,
      totalPhotos,
      totalVideos,
      totalPins,
      colourMismatches,
      electricalChecked,
      electricalIssues,
      mechChecked,
      mechTotal: activeFluids.length + activeMechanical.length,
      mechIssues,
    };
  }, [panelsState, segmentsState, intakeState.vehicle.powertrain]);

  const mlExportPayload = useMemo(() => {
    const annotations = TWENTY_TWO_PANELS.flatMap((panel) => {
      const rec = panelsState[panel.id];
      if (!rec || rec.imperfections.length === 0) return [];
      const panelLabel = getPanelLabel(panel, intakeState.vehicle.powertrain);
      return rec.imperfections.map((pin) => {
        const photo = rec.photos.find((p) => p.id === pin.photoId);
        return {
          panel_id: panel.id,
          panel_order: panel.order,
          panel_label: panelLabel,
          photo_local_path: photo?.localPath ?? null,
          pin_number: pin.pinNumber,
          nx: pin.nx,
          ny: pin.ny,
          defect_type: pin.defectType,
          severity: pin.severity,
          note: pin.note,
          created_at: pin.createdAt,
        };
      });
    });

    return {
      schema_version: 'pdi_annotations_v2',
      coordinate_space: 'normalized_0_to_1',
      vehicle: {
        vin: intakeState.vehicle.vinNumber,
        make: intakeState.vehicle.make,
        model: intakeState.vehicle.model,
        variant: intakeState.vehicle.variant,
        powertrain: intakeState.vehicle.powertrain,
        odometer_km: Number(intakeState.vehicle.odometerKm) || 0,
        baseline_12v_resting_v: Number(intakeState.baselineVoltageV) || null,
      },
      exterior_four_sides: EXTERIOR_SIDES.map((s) => ({
        side: s.id,
        photo_local_path: segmentsState.sides[s.id]?.photo?.localPath ?? null,
        colour_mismatch: Boolean(segmentsState.sides[s.id]?.hasColourMismatch),
        mismatch_note: segmentsState.sides[s.id]?.mismatchNote ?? '',
      })),
      annotations,
    };
  }, [panelsState, intakeState, segmentsState]);

  const mlExportJsonString = useMemo(
    () => JSON.stringify(mlExportPayload, null, 2),
    [mlExportPayload]
  );

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(mlExportJsonString);
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([mlExportJsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const vinSlug = intakeState.vehicle.vinNumber.trim() || 'VEHICLE';
    link.href = url;
    link.download = `baycheck_ml_annotations_${vinSlug}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const togglePanelInline = (panelId: string) => {
    setExpandedPanelId((prev) => (prev === panelId ? null : panelId));
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14">
      {/* Step 2 Header & Vehicle Context Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Step 2 of 5</span>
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
            <span className="font-medium text-slate-700">
              {intakeState.vehicle.make} {intakeState.vehicle.model}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-600">
              {intakeState.vehicle.vinNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-blue-700">
              {intakeState.vehicle.powertrain}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
            Inspection Segments: Paint &amp; Panels, Electricals, Mechanical
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums text-slate-600">
            <span>
              <strong className="font-semibold text-slate-900">
                {summary.inspected}/22
              </strong>{' '}
              panels
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              <strong className="font-semibold text-slate-900">
                {summary.electricalChecked}/{ELECTRICAL_CHECK_ITEMS.length}
              </strong>{' '}
              electricals
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              <strong className="font-semibold text-slate-900">
                {summary.mechChecked}/{summary.mechTotal}
              </strong>{' '}
              mechanical &amp; fluids
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-red-700 font-medium">
              {summary.totalPins +
                summary.colourMismatches +
                summary.electricalIssues +
                summary.mechIssues}{' '}
              flagged items
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToStep1}
            className="min-h-[42px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Step 1 Intake</span>
          </button>

          <button
            type="button"
            onClick={() => setExportModalOpen(true)}
            className="min-h-[42px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>ML Coords ({summary.totalPins})</span>
          </button>

          <button
            type="button"
            onClick={onProceedToStep3}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
          >
            <span>Proceed to Meters &amp; OBD</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 3-Segment Control Bar */}
      <div
        role="tablist"
        aria-label="Vehicle inspection segments"
        className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-xl bg-slate-200/75 border border-slate-200"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeSegment === 'paint_panels'}
          onClick={() => setActiveSegment('paint_panels')}
          className={`min-h-[48px] px-4 py-2.5 rounded-lg text-left transition-colors flex items-center justify-between gap-2 cursor-pointer ${
            activeSegment === 'paint_panels'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap">
            <Camera className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            <span>1. Paint &amp; All Panels</span>
          </span>
          <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
            {summary.inspected}/22
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSegment === 'electricals'}
          onClick={() => setActiveSegment('electricals')}
          className={`min-h-[48px] px-4 py-2.5 rounded-lg text-left transition-colors flex items-center justify-between gap-2 cursor-pointer ${
            activeSegment === 'electricals'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap">
            <Zap className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            <span>2. Outer Electricals</span>
          </span>
          <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
            {summary.electricalChecked}/{ELECTRICAL_CHECK_ITEMS.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSegment === 'mechanical'}
          onClick={() => setActiveSegment('mechanical')}
          className={`min-h-[48px] px-4 py-2.5 rounded-lg text-left transition-colors flex items-center justify-between gap-2 cursor-pointer ${
            activeSegment === 'mechanical'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap">
            <Wrench className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            <span>
              {intakeState.vehicle.powertrain === 'EV'
                ? '3. EV Drivetrain & Chassis'
                : '3. Mechanical & Fluids'}
            </span>
          </span>
          <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
            {summary.mechChecked}/{summary.mechTotal}
          </span>
        </button>
      </div>

      {/* SEGMENT 1: 4-SIDE PHOTOS & COLOUR MISMATCH + INLINE EXPAND-IN-PLACE PANELS */}
      {activeSegment === 'paint_panels' && (
        <div className="mt-6 space-y-6">
          <FourSideOverviewCard
            sides={segmentsState.sides}
            onCaptureSidePhoto={onCaptureSidePhoto}
            onRemoveSidePhoto={onRemoveSidePhoto}
            onToggleColourMismatch={onToggleColourMismatch}
            onUpdateMismatchNote={onUpdateMismatchNote}
          />

          <section aria-labelledby="inline-panels-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="inline-panels-heading"
                  className="text-base sm:text-lg font-bold tracking-tight text-slate-900"
                >
                  All 22 Panels — Tap Any Panel to Inspect Right Here
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Clicking any panel expands its camera capture, tap-to-mark defect annotator, and paint micron gauge directly in place without scrolling back up.
                </p>
              </div>
              {expandedPanelId && (
                <button
                  type="button"
                  onClick={() => setExpandedPanelId(null)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Collapse Open Panel
                </button>
              )}
            </div>

            {PANEL_GROUPS.map((group) => {
              const groupPanels = TWENTY_TWO_PANELS.filter(
                (p) => p.group === group.id
              );
              const groupLabel = getGroupLabel(
                group,
                intakeState.vehicle.powertrain
              );
              const groupDone = groupPanels.filter(
                (p) => getPanelStatus(panelsState[p.id]) !== 'Pending'
              ).length;

              return (
                <div
                  key={group.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
                >
                  <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      {groupLabel}
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {groupDone}/{groupPanels.length} inspected
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {groupPanels.map((panel) => {
                      const panelIdx = TWENTY_TWO_PANELS.findIndex(
                        (p) => p.id === panel.id
                      );
                      const rec = panelsState[panel.id] ?? {
                        panelId: panel.id,
                        markedClean: false,
                        photos: [],
                        videos: [],
                        imperfections: [],
                      };
                      const status = getPanelStatus(rec);
                      const label = getPanelLabel(
                        panel,
                        intakeState.vehicle.powertrain
                      );
                      const isExpanded = expandedPanelId === panel.id;
                      const paintId = PANEL_TO_PAINT_ID[panel.id];
                      const paintReading = paintId
                        ? metersState.paint[paintId]
                        : undefined;
                      const paintAnalysis = paintId
                        ? analyzePaintPanel(paintReading)
                        : null;

                      return (
                        <div key={panel.id}>
                          {/* Clickable Panel Accordion Header */}
                          <button
                            type="button"
                            onClick={() => togglePanelInline(panel.id)}
                            aria-expanded={isExpanded}
                            className={`w-full min-h-[60px] px-4 sm:px-5 py-3.5 text-left flex flex-wrap items-center justify-between gap-3 transition-colors cursor-pointer ${
                              isExpanded
                                ? 'bg-blue-50/70'
                                : 'hover:bg-slate-50/90'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <span className="font-mono text-xs font-semibold tabular-nums text-slate-400 w-6 shrink-0">
                                {String(panel.order).padStart(2, '0')}
                              </span>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-slate-900">
                                  {label}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono tabular-nums text-slate-500">
                                  <span className="inline-flex items-center gap-1">
                                    <Camera className="w-3 h-3" aria-hidden="true" />
                                    {rec.photos.length}
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <Video className="w-3 h-3" aria-hidden="true" />
                                    {rec.videos.length}
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 ${
                                      rec.imperfections.length > 0
                                        ? 'text-red-700 font-semibold'
                                        : ''
                                    }`}
                                  >
                                    <MapPin className="w-3 h-3" aria-hidden="true" />
                                    {rec.imperfections.length} pins
                                  </span>
                                  {paintAnalysis && paintAnalysis.mean !== null && (
                                    <span
                                      className={`inline-flex items-center gap-1 ${
                                        paintAnalysis.status ===
                                        'Repaint / Filler Alert'
                                          ? 'text-red-700 font-semibold'
                                          : paintAnalysis.status === 'Factory'
                                            ? 'text-emerald-700 font-medium'
                                            : 'text-amber-700 font-medium'
                                      }`}
                                    >
                                      <Gauge className="w-3 h-3" aria-hidden="true" />
                                      {paintAnalysis.mean} µm ({paintAnalysis.status})
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0">
                              <PanelStatusBadge status={status} />
                              {isExpanded ? (
                                <ChevronUp
                                  className="w-4 h-4 text-blue-700"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ChevronDown
                                  className="w-4 h-4 text-slate-400"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                          </button>

                          {/* Inline Expanded Workspace — Opens RIGHT HERE! */}
                          {isExpanded && (
                            <div className="p-4 sm:p-5 bg-slate-50/70 border-t border-slate-200 space-y-4">
                              {/* Inline Paint Thickness Gauge for Metal Panels (Synced with Step 3) */}
                              {paintId && (
                                <div className="rounded-xl bg-white border border-slate-200 p-4">
                                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                    <div className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1.5">
                                      <Gauge
                                        className="w-4 h-4 text-blue-700"
                                        aria-hidden="true"
                                      />
                                      <span>
                                        Inline Paint Thickness Gauge (µm) — Synced with Step 3
                                      </span>
                                    </div>
                                    <span
                                      className={`text-xs font-mono font-semibold tabular-nums ${
                                        paintAnalysis?.status ===
                                        'Repaint / Filler Alert'
                                          ? 'text-red-700'
                                          : paintAnalysis?.status === 'Factory'
                                            ? 'text-emerald-700'
                                            : paintAnalysis?.status === 'Pending'
                                              ? 'text-slate-400'
                                              : 'text-amber-700'
                                      }`}
                                    >
                                      {paintAnalysis?.mean !== null && paintAnalysis
                                        ? `Mean ${paintAnalysis.mean} µm · ${paintAnalysis.status}`
                                        : 'Factory ~80–150 µm'}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-3 gap-3">
                                    {(['top', 'mid', 'low'] as const).map((zone) => (
                                      <label key={zone} className="block">
                                        <span className="block text-[11px] font-medium text-slate-600 capitalize mb-1">
                                          {zone} (µm)
                                        </span>
                                        <input
                                          type="number"
                                          inputMode="decimal"
                                          value={paintReading?.[zone] ?? ''}
                                          onChange={(e) =>
                                            onUpdatePaint(paintId, zone, e.target.value)
                                          }
                                          placeholder="115"
                                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/25 focus:border-blue-600"
                                        />
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              )}

                              <PanelDetailCapture
                                panel={panel}
                                record={rec}
                                powertrain={intakeState.vehicle.powertrain}
                                hasPrev={panelIdx > 0}
                                hasNext={panelIdx < TWENTY_TWO_PANELS.length - 1}
                                onPrevPanel={() => {
                                  if (panelIdx > 0) {
                                    setExpandedPanelId(
                                      TWENTY_TWO_PANELS[panelIdx - 1].id
                                    );
                                  }
                                }}
                                onNextPanel={() => {
                                  if (panelIdx < TWENTY_TWO_PANELS.length - 1) {
                                    setExpandedPanelId(
                                      TWENTY_TWO_PANELS[panelIdx + 1].id
                                    );
                                  }
                                }}
                                onAddPhoto={onAddPhoto}
                                onDeletePhoto={onDeletePhoto}
                                onAddVideo={onAddVideo}
                                onDeleteVideo={onDeleteVideo}
                                onToggleMarkClean={onToggleMarkClean}
                                onSavePin={onSavePin}
                                onDeletePin={onDeletePin}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {/* SEGMENT 2: OUTER ELECTRICALS, CABIN CONTROLS & BODY OPENERS */}
      {activeSegment === 'electricals' && (
        <div className="mt-6">
          <ElectricalsSegmentView
            powertrain={intakeState.vehicle.powertrain}
            electricals={segmentsState.electricals}
            onUpdateStatus={onUpdateElectricalStatus}
            onUpdateNote={onUpdateElectricalNote}
            onToggleDirection={onToggleOrvmDirection}
            onMarkAllPendingOk={onMarkAllElectricalPendingOk}
          />
        </div>
      )}

      {/* SEGMENT 3: POWERTRAIN-ADAPTIVE EV DRIVETRAIN OR ICE MECHANICAL + COMMON CHASSIS */}
      {activeSegment === 'mechanical' && (
        <div className="mt-6">
          <MechanicalSegmentView
            powertrain={intakeState.vehicle.powertrain}
            fluids={segmentsState.fluids}
            mechanical={segmentsState.mechanical}
            onUpdateFluidLevel={onUpdateFluidLevel}
            onToggleFluidLeak={onToggleFluidLeak}
            onUpdateFluidNote={onUpdateFluidNote}
            onUpdateMechanicalStatus={onUpdateMechanicalStatus}
            onSelectMechanicalTag={onSelectMechanicalTag}
            onUpdateMechanicalNote={onUpdateMechanicalNote}
          />
        </div>
      )}

      {/* ML Training Normalized Coordinates Export Modal */}
      {exportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ml-export-title"
          onClick={() => setExportModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div>
                <h3
                  id="ml-export-title"
                  className="text-base font-semibold text-slate-900"
                >
                  Normalized Imperfection Annotations (ML Export)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Includes 4-side exterior photos, colour mismatch flags, and normalized coordinates (nx, ny from 0.0 to 1.0).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                aria-label="Close export modal"
                className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 bg-slate-950">
              <pre className="text-xs font-mono text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                {mlExportJsonString}
              </pre>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCopyJson}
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
    </main>
  );
}
