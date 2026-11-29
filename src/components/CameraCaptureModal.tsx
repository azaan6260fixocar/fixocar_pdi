import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  FolderOpen,
  RefreshCw,
  RotateCcw,
  SwitchCamera,
  X,
} from 'lucide-react';

export interface CapturedCameraFrame {
  dataUrl: string;
  fileName: string;
  localPath: string;
  capturedAt: string;
  source: 'camera_capture' | 'device_upload';
}

interface CameraCaptureModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  filePrefix: string;
  onCapture: (frame: CapturedCameraFrame) => void;
  onClose: () => void;
}

function buildFileMeta(prefix: string) {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const cleanPrefix = prefix.replace(/[^A-Za-z0-9_-]/g, '_').toUpperCase();
  const fileName = `${cleanPrefix}_${stamp}.jpg`;
  return {
    fileName,
    localPath: `/storage/emulated/0/DCIM/BayCheckPDI/${fileName}`,
    capturedAt: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export function CameraCaptureModal({
  open,
  title,
  subtitle,
  filePrefix,
  onCapture,
  onClose,
}: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<
    'starting' | 'live' | 'unavailable'
  >('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (!open) {
      stopStream();
      setCapturedPreview(null);
      setCameraError(null);
      return;
    }

    if (capturedPreview) {
      stopStream();
      return;
    }

    let cancelled = false;

    async function startCamera() {
      setCameraState('starting');
      setCameraError(null);

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraState('unavailable');
        setCameraError(
          'Live browser camera is unavailable in this environment. Use your device camera or choose a photo below.'
        );
        return;
      }

      try {
        stopStream();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1600 },
            height: { ideal: 1200 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCameraState('live');
      } catch {
        if (cancelled) return;
        setCameraState('unavailable');
        setCameraError(
          'Camera permission was blocked or no camera was detected. Tap "Open Device Camera / Gallery" below to capture a photo.'
        );
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [open, facingMode, capturedPreview]);

  if (!open) return null;

  const handleSnapFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    stopStream();
    setCapturedPreview(dataUrl);
  };

  const handleConfirmPhoto = () => {
    if (!capturedPreview) return;
    const meta = buildFileMeta(filePrefix);
    onCapture({
      dataUrl: capturedPreview,
      fileName: meta.fileName,
      localPath: meta.localPath,
      capturedAt: meta.capturedAt,
      source: 'camera_capture',
    });
    setCapturedPreview(null);
    onClose();
  };

  const handleNativeFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const sanitized = file.name.replace(/\s+/g, '_');
      onCapture({
        dataUrl,
        fileName: sanitized,
        localPath: `/storage/emulated/0/DCIM/BayCheckPDI/${sanitized}`,
        capturedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        source: 'device_upload',
      });
      stopStream();
      setCapturedPreview(null);
      onClose();
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={() => {
        stopStream();
        onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleNativeFileChange}
        className="sr-only"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-950 text-white rounded-2xl border border-slate-800 max-w-2xl w-full overflow-hidden shadow-2xl"
      >
        {/* Camera Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-semibold text-white truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-400 truncate mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            aria-label="Close camera"
            className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-slate-800 text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Live Viewfinder / Captured Preview */}
        <div className="relative aspect-[4/3] bg-black flex items-center justify-center overflow-hidden">
          {capturedPreview ? (
            <img
              src={capturedPreview}
              alt="Captured vehicle inspection preview"
              className="w-full h-full object-contain"
            />
          ) : cameraState === 'unavailable' ? (
            <div className="p-6 text-center max-w-md space-y-4">
              <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center mx-auto">
                <Camera className="w-6 h-6 text-slate-300" aria-hidden="true" />
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                {cameraError}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span>Open Device Camera / Gallery</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                  className="min-h-[44px] px-3.5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retry Camera</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {cameraState === 'starting' && (
                <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center">
                  <span className="text-sm text-slate-300">
                    Starting camera viewfinder...
                  </span>
                </div>
              )}
              {/* Framing Reticle */}
              <div className="pointer-events-none absolute inset-6 border border-white/25 rounded-xl" />
            </>
          )}
        </div>

        {/* Camera Controls */}
        <div className="px-4 sm:px-5 py-4 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          {capturedPreview ? (
            <>
              <button
                type="button"
                onClick={() => setCapturedPreview(null)}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Retake</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmPhoto}
                className="min-h-[44px] px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Use This Photo</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <FolderOpen className="w-4 h-4" aria-hidden="true" />
                <span>Device Camera / File</span>
              </button>

              {cameraState === 'live' && (
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((m) =>
                        m === 'environment' ? 'user' : 'environment'
                      )
                    }
                    className="min-h-[44px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <SwitchCamera className="w-4 h-4" aria-hidden="true" />
                    <span>Flip Lens</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSnapFrame}
                    className="min-h-[48px] px-6 py-2.5 rounded-full bg-white hover:bg-slate-100 text-slate-950 text-sm font-bold inline-flex items-center gap-2 shadow-lg cursor-pointer active:scale-[0.97]"
                  >
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    <span>Take Photo</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
