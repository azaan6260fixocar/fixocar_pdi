import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Code2,
  Copy,
  Download,
  X,
} from 'lucide-react';
import {
  DefectSeverity,
  DefectType,
  PanelPhotoCapture,
  PanelVideoCapture,
  Step1IntakeState,
  Step2PanelsState,
} from '../types/pdi';
import {
  getPanelLabel,
  getPanelStatus,
  TWENTY_TWO_PANELS,
} from '../data/panelsConfig';
import { PanelChecklistSidebar } from './PanelChecklistSidebar';
import { PanelDetailCapture } from './PanelDetailCapture';

interface Step2PanelCaptureProps {
  intakeState: Step1IntakeState;
  panelsState: Step2PanelsState;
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
}

export function Step2PanelCapture({
  intakeState,
  panelsState,
  onBackToStep1,
  onProceedToStep3,
  onAddPhoto,
  onDeletePhoto,
  onAddVideo,
  onDeleteVideo,
  onToggleMarkClean,
  onSavePin,
  onDeletePin,
}: Step2PanelCaptureProps) {
  const [selectedPanelId, setSelectedPanelId] = useState<string>(
    TWENTY_TWO_PANELS[0].id
  );
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list');
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const selectedIndex = TWENTY_TWO_PANELS.findIndex(
    (p) => p.id === selectedPanelId
  );
  const activePanel =
    TWENTY_TWO_PANELS[selectedIndex >= 0 ? selectedIndex : 0];
  const activeRecord = panelsState[activePanel.id] ?? {
    panelId: activePanel.id,
    markedClean: false,
    photos: [],
    videos: [],
    imperfections: [],
  };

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

    return {
      inspected: clean + flagged,
      clean,
      flagged,
      totalPhotos,
      totalVideos,
      totalPins,
    };
  }, [panelsState]);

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
      schema_version: 'pdi_annotations_v1',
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
      summary: {
        panels_total: TWENTY_TWO_PANELS.length,
        panels_clean: summary.clean,
        panels_flagged: summary.flagged,
        total_imperfections: annotations.length,
      },
      annotations,
    };
  }, [panelsState, intakeState, summary]);

  const mlExportJsonString = useMemo(
    () => JSON.stringify(mlExportPayload, null, 2),
    [mlExportPayload]
  );

  const handleSelectPanel = (panelId: string) => {
    setSelectedPanelId(panelId);
    setMobileView('detail');
    if (window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStepPanel = (direction: -1 | 1) => {
    const nextIdx = selectedIndex + direction;
    if (nextIdx >= 0 && nextIdx < TWENTY_TWO_PANELS.length) {
      setSelectedPanelId(TWENTY_TWO_PANELS[nextIdx].id);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(mlExportJsonString);
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      // Fallback ignored if clipboard is unavailable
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

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
      {/* Step 2 Header & Vehicle Context Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Step 2 of 5</span>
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
            Panel Capture &amp; Imperfection Tagging
          </h1>

          {/* Unboxed summary telemetry line */}
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums text-slate-600">
            <span>
              <strong className="font-semibold text-slate-900">
                {summary.inspected}/22
              </strong>{' '}
              panels inspected
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-emerald-700 font-medium">
              {summary.clean} Clean
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-red-700 font-medium">
              {summary.flagged} Flagged
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              {summary.totalPhotos} photos · {summary.totalVideos} videos ·{' '}
              {summary.totalPins} pins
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

      {/* Mobile View Switcher (Back to 22-Panel Checklist when in Detail View) */}
      <div className="lg:hidden mt-4">
        {mobileView === 'detail' ? (
          <button
            type="button"
            onClick={() => setMobileView('list')}
            className="min-h-[44px] w-full px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-800 flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ArrowLeft className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>Back to 22-Panel Checklist</span>
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {summary.inspected}/22
            </span>
          </button>
        ) : null}
      </div>

      {/* Main 2-Column Responsive Workspace */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={`lg:col-span-5 ${
            mobileView === 'detail' ? 'hidden lg:block' : 'block'
          }`}
        >
          <PanelChecklistSidebar
            powertrain={intakeState.vehicle.powertrain}
            panelsState={panelsState}
            selectedPanelId={activePanel.id}
            onSelectPanel={handleSelectPanel}
          />
        </div>

        <div
          className={`lg:col-span-7 ${
            mobileView === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          <PanelDetailCapture
            panel={activePanel}
            record={activeRecord}
            powertrain={intakeState.vehicle.powertrain}
            hasPrev={selectedIndex > 0}
            hasNext={selectedIndex < TWENTY_TWO_PANELS.length - 1}
            onPrevPanel={() => handleStepPanel(-1)}
            onNextPanel={() => handleStepPanel(1)}
            onAddPhoto={onAddPhoto}
            onDeletePhoto={onDeletePhoto}
            onAddVideo={onAddVideo}
            onDeleteVideo={onDeleteVideo}
            onToggleMarkClean={onToggleMarkClean}
            onSavePin={onSavePin}
            onDeletePin={onDeletePin}
          />
        </div>
      </div>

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
                  All pins use resolution-independent normalized coordinates (nx, ny from 0.0 to 1.0).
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
