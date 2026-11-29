import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Compass,
  FolderOpen,
  Play,
  Square,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {
  DefectSeverity,
  DefectType,
  ImperfectionPin,
  PanelDefinition,
  PanelInspectionRecord,
  PanelPhotoCapture,
  PanelVideoCapture,
  PowertrainType,
} from '../types/pdi';
import {
  getGroupLabel,
  getPanelFramingGuidance,
  getPanelLabel,
  getPanelStatus,
  getSampleImageForPanel,
  PANEL_GROUPS,
} from '../data/panelsConfig';
import { PanelStatusBadge } from './PanelChecklistSidebar';
import { ImperfectionAnnotator } from './ImperfectionAnnotator';
import { ImperfectionBottomSheet } from './ImperfectionBottomSheet';
import {
  CameraCaptureModal,
  CapturedCameraFrame,
} from './CameraCaptureModal';

interface PanelDetailCaptureProps {
  panel: PanelDefinition;
  record: PanelInspectionRecord;
  powertrain: PowertrainType;
  hasPrev: boolean;
  hasNext: boolean;
  onPrevPanel: () => void;
  onNextPanel: () => void;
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

function formatDurationBadge(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PanelDetailCapture({
  panel,
  record,
  powertrain,
  hasPrev,
  hasNext,
  onPrevPanel,
  onNextPanel,
  onAddPhoto,
  onDeletePhoto,
  onAddVideo,
  onDeleteVideo,
  onToggleMarkClean,
  onSavePin,
  onDeletePin,
}: PanelDetailCaptureProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activePhotoId, setActivePhotoId] = useState<string | null>(
    record.photos[0]?.id ?? null
  );
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [cleanBlockedHint, setCleanBlockedHint] = useState(false);
  const [previewVideo, setPreviewVideo] = useState<PanelVideoCapture | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  // Tap-to-mark bottom sheet state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingPin, setEditingPin] = useState<ImperfectionPin | null>(null);
  const [pendingCoords, setPendingCoords] = useState<{ nx: number; ny: number } | null>(
    null
  );

  // Keep activePhotoId synchronized when switching panels or adding/removing photos
  useEffect(() => {
    setIsRecording(false);
    setRecordingSec(0);
    setCleanBlockedHint(false);
    setSheetOpen(false);
    setEditingPin(null);
    setPendingCoords(null);
  }, [panel.id]);

  useEffect(() => {
    if (record.photos.length === 0) {
      setActivePhotoId(null);
    } else if (!record.photos.some((p) => p.id === activePhotoId)) {
      setActivePhotoId(record.photos[record.photos.length - 1].id);
    }
  }, [record.photos, activePhotoId]);

  // Live 5–10s walk-around video recording timer
  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordingSec((prev) => {
        const next = prev + 1;
        if (next >= 10) {
          window.clearInterval(timer);
          finalizeVideoCapture(10);
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecording, panel.id, powertrain]);

  const panelLabel = getPanelLabel(panel, powertrain);
  const framingGuidance = getPanelFramingGuidance(panel, powertrain);
  const groupMeta = PANEL_GROUPS.find((g) => g.id === panel.group);
  const groupLabel = groupMeta ? getGroupLabel(groupMeta, powertrain) : panel.group;
  const status = getPanelStatus(record);
  const activePhoto =
    record.photos.find((p) => p.id === activePhotoId) ?? record.photos[0] ?? null;

  const pinsForActivePhoto = activePhoto
    ? record.imperfections.filter((pin) => pin.photoId === activePhoto.id)
    : [];

  const handleCaptureStillPhoto = () => {
    setCameraOpen(true);
  };

  const handleCameraFrame = (frame: CapturedCameraFrame) => {
    const newPhoto: PanelPhotoCapture = {
      id: `photo-${panel.id}-${Date.now()}`,
      localPath: frame.localPath,
      fileName: frame.fileName,
      previewUrl: frame.dataUrl,
      capturedAt: frame.capturedAt,
      source: frame.source,
    };
    onAddPhoto(panel.id, newPhoto);
    setActivePhotoId(newPhoto.id);
    setCameraOpen(false);
  };

  const handleUploadStillPhoto = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const previewUrl = typeof reader.result === 'string' ? reader.result : '';
      const now = new Date();
      const sanitized = file.name.replace(/\s+/g, '_');
      const newPhoto: PanelPhotoCapture = {
        id: `photo-${panel.id}-${Date.now()}`,
        localPath: `/storage/emulated/0/DCIM/BayCheckPDI/${sanitized}`,
        fileName: sanitized,
        previewUrl,
        capturedAt: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        source: 'device_upload',
      };
      onAddPhoto(panel.id, newPhoto);
      setActivePhotoId(newPhoto.id);
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const finalizeVideoCapture = (durationSec: number) => {
    const clampedSec = Math.max(5, Math.min(10, durationSec));
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const stamp = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    const code = `P${String(panel.order).padStart(2, '0')}`;
    const slug = panel.id.toUpperCase().replace(/-/g, '_');
    const fileName = `${code}_${slug}_CLIP_${clampedSec}S_${stamp}.mp4`;

    const clip: PanelVideoCapture = {
      id: `vid-${panel.id}-${Date.now()}`,
      localPath: `/storage/emulated/0/DCIM/BayCheckPDI/${fileName}`,
      fileName,
      durationSec: clampedSec,
      capturedAt: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      posterUrl: getSampleImageForPanel(panel, powertrain),
    };
    setIsRecording(false);
    setRecordingSec(0);
    onAddVideo(panel.id, clip);
  };

  const handleVideoButtonClick = () => {
    if (!isRecording) {
      setRecordingSec(0);
      setIsRecording(true);
      return;
    }
    finalizeVideoCapture(recordingSec < 5 ? 7 : recordingSec);
  };

  const handleMarkCleanClick = () => {
    if (record.imperfections.length > 0) {
      setCleanBlockedHint(true);
      return;
    }
    setCleanBlockedHint(false);
    onToggleMarkClean(panel.id);
  };

  const handleImageTap = (nx: number, ny: number) => {
    if (!activePhoto) return;
    setEditingPin(null);
    setPendingCoords({ nx, ny });
    setSheetOpen(true);
    setCleanBlockedHint(false);
  };

  const handleSelectPin = (pin: ImperfectionPin) => {
    setEditingPin(pin);
    setPendingCoords({ nx: pin.nx, ny: pin.ny });
    setSheetOpen(true);
  };

  const handleSaveSheet = (payload: {
    defectType: DefectType;
    severity: DefectSeverity;
    note: string;
  }) => {
    if (!activePhoto || !pendingCoords) return;
    onSavePin(panel.id, {
      existingPinId: editingPin?.id,
      photoId: editingPin?.photoId ?? activePhoto.id,
      nx: pendingCoords.nx,
      ny: pendingCoords.ny,
      defectType: payload.defectType,
      severity: payload.severity,
      note: payload.note,
    });
    setSheetOpen(false);
    setEditingPin(null);
    setPendingCoords(null);
  };

  const nextPinNumber = editingPin
    ? editingPin.pinNumber
    : record.imperfections.length + 1;

  return (
    <section
      aria-labelledby="panel-detail-heading"
      className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleUploadStillPhoto}
        className="sr-only"
        aria-label={`Upload still photo for ${panelLabel}`}
      />

      {/* Panel Detail Header & Linear Prev/Next Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums font-medium text-slate-700">
              Panel {String(panel.order).padStart(2, '0')} of 22
            </span>
            <span aria-hidden="true">·</span>
            <span>{groupLabel}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h2
              id="panel-detail-heading"
              className="text-lg sm:text-xl font-bold tracking-tight text-slate-900"
            >
              {panelLabel}
            </h2>
            <PanelStatusBadge status={status} />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={onPrevPanel}
            className={`min-h-[40px] px-3 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              hasPrev
                ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer'
                : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={onNextPanel}
            className={`min-h-[40px] px-3 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              hasNext
                ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer'
                : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <span>Next</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Framing Guidance Strip (hairline bordered, no thick left accent border) */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex items-start gap-3">
        <Compass className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs leading-relaxed text-slate-700">
          <span className="font-semibold text-slate-900">Framing Guidance:</span>{' '}
          {framingGuidance}
        </div>
      </div>

      {panel.quickTags && panel.quickTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-xs font-semibold text-slate-600 mr-1">
            Quick Checklist / Condition Tags:
          </span>
          {panel.quickTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                if (!activePhoto) {
                  alert('Please capture or upload a photo first to log a tagged condition pin.');
                  return;
                }
                setEditingPin(null);
                setPendingCoords({ nx: 0.5, ny: 0.5 });
                setSheetOpen(true);
              }}
              className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>+ {tag}</span>
            </button>
          ))}
        </div>
      )}

      {/* Capture Action Slots: Still Photo, 5-10s Video Clip, Mark Panel Clean */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Slot 1: Still Photo Capture */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-800">Still Photo</span>
              <span className="font-mono tabular-nums">
                {record.photos.length} saved
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              High-res frame for reflection &amp; pin tagging.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCaptureStillPhoto}
              className="flex-1 min-h-[42px] px-3 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer active:scale-[0.98]"
            >
              <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Capture Photo</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Upload local photo file"
              aria-label="Upload local photo file"
              className="min-h-[42px] min-w-[42px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Slot 2: 5–10s Walk-Around Video Clip */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-800">Walk-Around Clip</span>
              <span className="font-mono tabular-nums">
                {isRecording
                  ? `REC ${formatDurationBadge(recordingSec)}`
                  : '5–10s target'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Slow reflection pan across panel seam lines.
            </p>
          </div>
          <button
            type="button"
            onClick={handleVideoButtonClick}
            className={`w-full min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer active:scale-[0.98] ${
              isRecording
                ? 'bg-red-700 hover:bg-red-800 text-white'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="w-3.5 h-3.5 shrink-0 fill-current" aria-hidden="true" />
                <span>
                  Stop &amp; Save ({recordingSec < 5 ? 'saves 7s' : `${recordingSec}s`})
                </span>
              </>
            ) : (
              <>
                <Video className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Record 5–10s Clip</span>
              </>
            )}
          </button>
        </div>

        {/* Slot 3: Mark Panel Clean */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-800">Panel Sign-Off</span>
              <span className="font-mono tabular-nums">{status}</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Sign off when panel clearcoat &amp; gaps pass.
            </p>
          </div>
          <button
            type="button"
            onClick={handleMarkCleanClick}
            className={`w-full min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition-colors whitespace-nowrap cursor-pointer active:scale-[0.98] ${
              status === 'Clean'
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-700'
                : record.imperfections.length > 0
                  ? 'bg-slate-100 text-slate-400 border-slate-200'
                  : 'bg-white hover:bg-emerald-50 text-emerald-800 border-emerald-300'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {status === 'Clean' ? 'Marked Panel Clean' : 'Mark Panel Clean'}
            </span>
          </button>
        </div>
      </div>

      {/* Inline explanation if user tries to Mark Clean while defects exist */}
      {cleanBlockedHint && record.imperfections.length > 0 && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900 flex items-center justify-between gap-3">
          <span>
            This panel has {record.imperfections.length} flagged{' '}
            {record.imperfections.length === 1 ? 'imperfection' : 'imperfections'}.
            Remove marked pins before marking the panel Clean.
          </span>
          <button
            type="button"
            onClick={() => setCleanBlockedHint(false)}
            className="font-medium underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Multi-photo thumbnail strip (when >= 1 photo exists) */}
      {record.photos.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {record.photos.map((photo, idx) => {
            const isActive = photo.id === activePhoto?.id;
            const photoPinCount = record.imperfections.filter(
              (p) => p.photoId === photo.id
            ).length;
            return (
              <div
                key={photo.id}
                className={`flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-lg border shrink-0 transition-colors ${
                  isActive
                    ? 'bg-blue-50 border-blue-600'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActivePhotoId(photo.id)}
                  className="flex items-center gap-2 text-left cursor-pointer"
                >
                  <img
                    src={photo.previewUrl}
                    alt={`Frame ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-10 h-8 rounded object-cover bg-slate-200"
                  />
                  <div className="pr-1">
                    <div className="text-[11px] font-semibold text-slate-900 whitespace-nowrap">
                      Frame {idx + 1}
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {photoPinCount} {photoPinCount === 1 ? 'pin' : 'pins'}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePhoto(panel.id, photo.id)}
                  aria-label={`Remove Frame ${idx + 1}`}
                  className="p-1 rounded hover:bg-red-100 text-slate-400 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Tap-to-Mark Imperfection Annotator */}
      <ImperfectionAnnotator
        panelLabel={panelLabel}
        activePhoto={activePhoto}
        pinsForActivePhoto={pinsForActivePhoto}
        allPanelPins={record.imperfections}
        pendingTapCoords={sheetOpen && !editingPin ? pendingCoords : null}
        onImageTap={handleImageTap}
        onSelectPin={handleSelectPin}
        onDeletePin={(pinId) => onDeletePin(panel.id, pinId)}
      />

      {/* Walk-Around Video Clips Attached List (with Duration Badge) */}
      <div className="pt-4 border-t border-slate-200">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h4 className="text-xs font-semibold text-slate-700">
            Walk-Around Video Clips (5–10s)
          </h4>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {record.videos.length} attached
          </span>
        </div>

        {record.videos.length === 0 ? (
          <p className="text-xs text-slate-500">
            No walk-around clip recorded for this panel yet.
          </p>
        ) : (
          <div className="space-y-2">
            {record.videos.map((clip) => (
              <div
                key={clip.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => setPreviewVideo(clip)}
                  className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer group"
                >
                  <div className="relative w-20 h-14 rounded-lg overflow-hidden bg-slate-900 shrink-0">
                    <img
                      src={clip.posterUrl}
                      alt={`Walk-around video thumbnail for ${panelLabel}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center">
                        <Play className="w-3 h-3 fill-current ml-0.5" aria-hidden="true" />
                      </span>
                    </div>
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-white font-mono text-[10px] font-semibold tabular-nums">
                      {formatDurationBadge(clip.durationSec)}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {clip.fileName}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-semibold tabular-nums shrink-0">
                        {clip.durationSec}s
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-slate-500 truncate mt-0.5">
                      {clip.localPath}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteVideo(panel.id, clip.id)}
                  aria-label={`Remove video clip ${clip.fileName}`}
                  className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-700 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Sheet Imperfection Editor */}
      <ImperfectionBottomSheet
        open={sheetOpen}
        panelLabel={panelLabel}
        pinNumber={nextPinNumber}
        nx={pendingCoords?.nx ?? 0.5}
        ny={pendingCoords?.ny ?? 0.5}
        existingPin={editingPin}
        onClose={() => {
          setSheetOpen(false);
          setEditingPin(null);
          setPendingCoords(null);
        }}
        onSave={handleSaveSheet}
        onDelete={
          editingPin
            ? (pinId) => {
                onDeletePin(panel.id, pinId);
                setSheetOpen(false);
                setEditingPin(null);
                setPendingCoords(null);
              }
            : undefined
        }
      />

      {/* Video Clip Preview Modal */}
      {previewVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Walk-around video clip preview"
          onClick={() => setPreviewVideo(null)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-slate-900 truncate">
                    {panelLabel} — Walk-Around Clip
                  </h4>
                  <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[11px] font-semibold tabular-nums shrink-0">
                    {formatDurationBadge(previewVideo.durationSec)}
                  </span>
                </div>
                <p className="font-mono text-[11px] text-slate-500 truncate mt-0.5">
                  {previewVideo.localPath}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewVideo(null)}
                aria-label="Close video preview"
                className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="relative aspect-[4/3] bg-slate-900 overflow-hidden">
              <img
                src={previewVideo.posterUrl}
                alt={`Walk-around clip frame for ${panelLabel}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-5 py-4 flex items-center justify-between text-xs text-white">
                <span>
                  Local walk-around clip attached ({previewVideo.durationSec}s · 1080p 30fps)
                </span>
                <span className="font-mono tabular-nums">
                  {previewVideo.capturedAt}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Live Camera Capture Modal */}
      <CameraCaptureModal
        open={cameraOpen}
        title={`Capture ${panelLabel}`}
        subtitle={framingGuidance}
        filePrefix={`P${String(panel.order).padStart(2, '0')}_${panel.id}`}
        onCapture={handleCameraFrame}
        onClose={() => setCameraOpen(false)}
      />
    </section>
  );
}
