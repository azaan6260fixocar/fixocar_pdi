import { useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Expand,
  FolderOpen,
  ImageOff,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { PowertrainType, VinOdometerPhoto } from '../types/pdi';
import { SAMPLE_IMAGE_PATHS } from '../data/pdiConfig';

interface VinPhotoCardProps {
  photo: VinOdometerPhoto | null;
  powertrain: PowertrainType;
  vinNumber: string;
  odometerKm: string;
  onAttachPhoto: (photo: VinOdometerPhoto) => void;
  onRemovePhoto: () => void;
}

function buildLocalCapturePath(powertrain: PowertrainType, vinNumber: string): {
  localPath: string;
  fileName: string;
  capturedAt: string;
} {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const dateStamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const cleanVin = vinNumber.trim().replace(/[^A-Za-z0-9]/g, '').slice(-6).toUpperCase();
  const suffix = cleanVin ? `${powertrain}_${cleanVin}` : powertrain;
  const fileName = `VIN_ODO_${suffix}_${dateStamp}.jpg`;
  const timeText = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return {
    localPath: `/storage/emulated/0/DCIM/BayCheckPDI/${fileName}`,
    fileName,
    capturedAt: `${timeText} · Local device storage`,
  };
}

export function VinPhotoCard({
  photo,
  powertrain,
  vinNumber,
  odometerKm,
  onAttachPhoto,
  onRemovePhoto,
}: VinPhotoCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [imageError, setImageError] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const handlePlaceholderCapture = () => {
    setImageError(false);
    const meta = buildLocalCapturePath(powertrain, vinNumber);
    const previewUrl =
      powertrain === 'EV' ? SAMPLE_IMAGE_PATHS.ev : SAMPLE_IMAGE_PATHS.ice;

    onAttachPhoto({
      localPath: meta.localPath,
      previewUrl,
      capturedAt: meta.capturedAt,
      source: 'placeholder_capture',
      fileName: meta.fileName,
    });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImageError(false);

    const reader = new FileReader();
    reader.onload = () => {
      const previewUrl = typeof reader.result === 'string' ? reader.result : '';
      const now = new Date();
      const timeText = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const sanitizedName = file.name.replace(/\s+/g, '_');

      onAttachPhoto({
        localPath: `/storage/emulated/0/DCIM/BayCheckPDI/${sanitizedName}`,
        previewUrl,
        capturedAt: `${timeText} · Attached file`,
        source: 'device_upload',
        fileName: sanitizedName,
      });
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  return (
    <div id="section-vin-photo" className="pt-6 border-t border-slate-200">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            VIN / Odometer Verification Photo
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Frame both the stamped VIN plate or decal and the powered-on odometer cluster.
          </p>
        </div>
        <span
          className={`text-xs font-medium inline-flex items-center gap-1.5 ${
            photo ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          {photo ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Photo attached</span>
            </>
          ) : (
            <span>Required before Panel Capture</span>
          )}
        </span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Select local VIN and odometer photo"
      />

      {!photo ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5 sm:p-6 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-900">
                No VIN / Odometer image captured yet
              </p>
              <p className="text-xs text-slate-500 max-w-md">
                Use the simulated field camera capture to attach a local image path and thumbnail preview, or pick an image file from your device.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handlePlaceholderCapture}
                className="min-h-[44px] px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Capture VIN / Odometer</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-4 py-2.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <FolderOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Choose File</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 p-4 items-center">
            {/* Thumbnail preview */}
            <div className="sm:col-span-5 relative group rounded-lg overflow-hidden bg-slate-900 aspect-[4/3]">
              {!imageError && photo.previewUrl ? (
                <img
                  src={photo.previewUrl}
                  alt={`Captured VIN and odometer verification photo for ${vinNumber || 'vehicle'}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-slate-800 to-slate-900 text-slate-200">
                  <ImageOff className="w-6 h-6 mb-1.5 text-slate-400" aria-hidden="true" />
                  <span className="text-xs font-medium">VIN / Odometer Preview</span>
                  <span className="text-[11px] font-mono text-slate-400 mt-0.5 truncate max-w-full">
                    {photo.fileName}
                  </span>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3 pt-6 pb-2 flex items-end justify-between gap-2">
                <div className="text-[11px] text-white/95 font-mono tabular-nums truncate">
                  {odometerKm ? `${odometerKm} km` : 'ODO pending'}
                  {vinNumber ? ` · ${vinNumber.slice(-6)}` : ''}
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Inspect VIN and odometer photo full size"
                  className="min-h-[32px] min-w-[32px] rounded-md bg-black/50 hover:bg-black/75 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Expand className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Attached Local Path & Controls */}
            <div className="sm:col-span-7 flex flex-col justify-between gap-3 min-w-0">
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>{photo.capturedAt}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {photo.source === 'placeholder_capture'
                      ? 'Camera capture'
                      : 'Local upload'}
                  </span>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    Attached Local Image Path
                  </span>
                  <div
                    title={photo.localPath}
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 font-mono text-xs text-slate-800 break-all leading-relaxed"
                  >
                    {photo.localPath}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handlePlaceholderCapture}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Retake Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Replace File</span>
                </button>
                <button
                  type="button"
                  onClick={onRemovePhoto}
                  className="min-h-[40px] px-3 py-2 rounded-lg text-red-700 hover:bg-red-50 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-size Photo Lightbox */}
      {lightboxOpen && photo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="VIN and odometer full-size preview"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-slate-900 truncate">
                  VIN &amp; Odometer Photo Verification
                </h4>
                <p className="text-xs font-mono text-slate-500 truncate mt-0.5">
                  {photo.localPath}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close preview"
                className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="bg-slate-900 aspect-[4/3] w-full flex items-center justify-center">
              {!imageError && photo.previewUrl ? (
                <img
                  src={photo.previewUrl}
                  alt="Full-size VIN and odometer verification capture"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-slate-300 text-sm">Preview image unavailable</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
