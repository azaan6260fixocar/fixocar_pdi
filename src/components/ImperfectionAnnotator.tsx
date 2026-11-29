import { useState } from 'react';
import { Crosshair, ImageOff, Pencil, Trash2 } from 'lucide-react';
import {
  DefectSeverity,
  ImperfectionPin,
  PanelPhotoCapture,
} from '../types/pdi';

interface ImperfectionAnnotatorProps {
  panelLabel: string;
  activePhoto: PanelPhotoCapture | null;
  pinsForActivePhoto: ImperfectionPin[];
  allPanelPins: ImperfectionPin[];
  pendingTapCoords: { nx: number; ny: number } | null;
  onImageTap: (nx: number, ny: number) => void;
  onSelectPin: (pin: ImperfectionPin) => void;
  onDeletePin: (pinId: string) => void;
}

function getPinBadgeClasses(severity: DefectSeverity): string {
  switch (severity) {
    case 'Major':
      return 'bg-red-600 text-white ring-white';
    case 'Moderate':
      return 'bg-amber-600 text-white ring-white';
    default:
      return 'bg-blue-700 text-white ring-white';
  }
}

function getSeverityTextClasses(severity: DefectSeverity): string {
  switch (severity) {
    case 'Major':
      return 'text-red-700';
    case 'Moderate':
      return 'text-amber-700';
    default:
      return 'text-slate-700';
  }
}

export function ImperfectionAnnotator({
  panelLabel,
  activePhoto,
  pinsForActivePhoto,
  allPanelPins,
  pendingTapCoords,
  onImageTap,
  onSelectPin,
  onDeletePin,
}: ImperfectionAnnotatorProps) {
  const [imageError, setImageError] = useState(false);

  const handleCanvasClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!activePhoto) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const rawX = (event.clientX - rect.left) / rect.width;
    const rawY = (event.clientY - rect.top) / rect.height;
    const nx = Number(Math.max(0, Math.min(1, rawX)).toFixed(4));
    const ny = Number(Math.max(0, Math.min(1, rawY)).toFixed(4));
    onImageTap(nx, ny);
  };

  if (!activePhoto) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-5 py-10 text-center">
        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-500 flex items-center justify-center mx-auto mb-3">
          <Crosshair className="w-5 h-5" aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold text-slate-900">
          Capture a still photo to enable Tap-to-Mark tagging
        </p>
        <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
          Once a still image is attached for {panelLabel}, tap directly on any dent, scratch, paint blemish, or gap to place a numbered pin stored with normalized (nx, ny) coordinates.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Canvas Header Instruction */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
          <Crosshair className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
          Tap image to place a numbered imperfection pin
        </span>
        <span className="font-mono tabular-nums text-[11px] text-slate-500">
          Coords normalized 0.0000 – 1.0000 · {pinsForActivePhoto.length}{' '}
          {pinsForActivePhoto.length === 1 ? 'pin' : 'pins'} on frame
        </span>
      </div>

      {/* Interactive Image Overlay */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Tap to mark imperfection on ${panelLabel} photo`}
        onClick={handleCanvasClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onImageTap(0.5, 0.5);
          }
        }}
        className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-slate-900 border border-slate-200 select-none cursor-crosshair focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
      >
        {!imageError && activePhoto.previewUrl ? (
          <img
            src={activePhoto.previewUrl}
            alt={`Inspection capture for ${panelLabel}`}
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover pointer-events-none"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-300 bg-gradient-to-br from-slate-800 to-slate-900 pointer-events-none">
            <ImageOff className="w-7 h-7 mb-2 text-slate-400" aria-hidden="true" />
            <span className="text-sm font-medium">{panelLabel}</span>
            <span className="text-xs font-mono text-slate-400 mt-0.5">
              {activePhoto.fileName}
            </span>
          </div>
        )}

        {/* Subtle Bottom Contrast Scrim for Local File Path */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3.5 pt-8 pb-2.5 flex items-end justify-between gap-3">
          <span className="font-mono text-[11px] text-white/90 truncate">
            {activePhoto.localPath}
          </span>
          <span className="font-mono text-[11px] text-white/80 whitespace-nowrap shrink-0">
            {activePhoto.capturedAt}
          </span>
        </div>

        {/* Pending Tap Reticle while Bottom Sheet is Open */}
        {pendingTapCoords && (
          <div
            style={{
              left: `${pendingTapCoords.nx * 100}%`,
              top: `${pendingTapCoords.ny * 100}%`,
            }}
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-blue-700/90 text-white ring-2 ring-white shadow-lg flex items-center justify-center font-mono text-xs font-bold"
          >
            +
          </div>
        )}

        {/* Saved Numbered Marker Pins (Positioned by Normalized nx, ny) */}
        {pinsForActivePhoto.map((pin) => (
          <button
            key={pin.id}
            type="button"
            title={`Pin #${pin.pinNumber}: ${pin.defectType} (${pin.severity})`}
            aria-label={`Edit Pin ${pin.pinNumber}: ${pin.defectType}, ${pin.severity} severity`}
            style={{
              left: `${pin.nx * 100}%`,
              top: `${pin.ny * 100}%`,
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPin(pin);
            }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 min-w-[30px] min-h-[30px] w-8 h-8 rounded-full ring-2 shadow-md font-mono text-xs font-bold tabular-nums flex items-center justify-center transition-transform hover:scale-110 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-400 ${getPinBadgeClasses(
              pin.severity
            )}`}
          >
            {pin.pinNumber}
          </button>
        ))}
      </div>

      {/* Marked Imperfections Table / List */}
      <div className="pt-2">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
          <h4 className="text-xs font-semibold text-slate-700">
            Marked Imperfections on This Panel
          </h4>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {allPanelPins.length} total
          </span>
        </div>

        {allPanelPins.length === 0 ? (
          <p className="py-3 text-xs text-slate-500">
            No imperfections tagged yet. Tap the photo above to place a marker pin, or mark this panel Clean if clear.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {allPanelPins.map((pin) => (
              <div
                key={pin.id}
                className="py-3 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`mt-0.5 w-6 h-6 rounded-full font-mono text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0 ${getPinBadgeClasses(
                      pin.severity
                    )}`}
                  >
                    {pin.pinNumber}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                      <span className="font-semibold text-slate-900">
                        {pin.defectType}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span
                        className={`text-xs font-semibold ${getSeverityTextClasses(
                          pin.severity
                        )}`}
                      >
                        {pin.severity}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-slate-500">
                        nx {pin.nx.toFixed(4)}, ny {pin.ny.toFixed(4)}
                      </span>
                    </div>
                    {pin.note ? (
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {pin.note}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400 italic mt-0.5">
                        No note added
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectPin(pin)}
                    aria-label={`Edit Pin ${pin.pinNumber}`}
                    className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePin(pin.id)}
                    aria-label={`Delete Pin ${pin.pinNumber}`}
                    className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-700 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
