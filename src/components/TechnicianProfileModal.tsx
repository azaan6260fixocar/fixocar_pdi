import { useEffect } from 'react';
import {
  CheckCircle2,
  FileCode2,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  APP_BUILD_METADATA,
  APP_RUNTIME_CONFIG,
  getEnvBadgeClasses,
  TechnicianProfile,
} from '../config/appConfig';

interface TechnicianProfileModalProps {
  open: boolean;
  profile: TechnicianProfile;
  onUpdateProfile: (next: TechnicianProfile) => void;
  onClose: () => void;
}

export function TechnicianProfileModal({
  open,
  profile,
  onUpdateProfile,
  onClose,
}: TechnicianProfileModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tech-settings-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Mobile grab handle */}
        <div className="pt-3 pb-1 flex justify-center sm:hidden" aria-hidden="true">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
          <div>
            <h2
              id="tech-settings-title"
              className="text-base font-semibold text-slate-900"
            >
              Technician Profile &amp; App Build Settings
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stamped onto every generated PDI report footer and ML export payload.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close technician settings"
            className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-6">
          {/* Technician Identity */}
          <div className="space-y-3.5">
            <div className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>Inspector Identity</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="tech-name-input"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Technician Name
                </label>
                <input
                  id="tech-name-input"
                  type="text"
                  value={profile.name}
                  onChange={(e) =>
                    onUpdateProfile({ ...profile, name: e.target.value })
                  }
                  placeholder="e.g. Aarav Menon"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label
                  htmlFor="tech-id-input"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Certification / Inspector ID
                </label>
                <input
                  id="tech-id-input"
                  type="text"
                  value={profile.inspectorId}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      inspectorId: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="PDI-TECH-042"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-white border border-slate-300 font-mono text-sm uppercase text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
            </div>
          </div>

          {/* App Version & Environment Metadata */}
          <div className="pt-5 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
                <FileCode2 className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <span>App Build &amp; Environment</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded-md border font-mono text-[11px] font-semibold ${getEnvBadgeClasses(
                  APP_BUILD_METADATA.envBadgeLabel
                )}`}
              >
                {APP_BUILD_METADATA.envBadgeLabel}
              </span>
            </div>

            <dl className="rounded-xl bg-slate-50 border border-slate-200 divide-y divide-slate-200/80 text-xs">
              <div className="px-4 py-2.5 flex items-center justify-between gap-3">
                <dt className="text-slate-500">Version (versionName+versionCode)</dt>
                <dd className="font-mono font-semibold tabular-nums text-slate-900">
                  v{APP_BUILD_METADATA.fullVersion}
                </dd>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between gap-3">
                <dt className="text-slate-500">Application ID</dt>
                <dd className="font-mono text-slate-800">
                  {APP_BUILD_METADATA.packageName}
                </dd>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between gap-3">
                <dt className="text-slate-500">Runtime Environment</dt>
                <dd className="font-mono text-slate-800">
                  {APP_BUILD_METADATA.envName}
                </dd>
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between gap-3">
                <dt className="text-slate-500">Backend Endpoints (--dart-define)</dt>
                <dd className="text-slate-700 font-medium">
                  {APP_RUNTIME_CONFIG.hasApiBaseUrl ||
                  APP_RUNTIME_CONFIG.hasSupabaseConfig
                    ? 'Configured via build env'
                    : 'Offline / Local Draft Mode'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Release Signing & Secret Hygiene Checklist */}
          <div className="pt-5 border-t border-slate-200 space-y-2.5">
            <div className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Release Signing &amp; Secret Safeguards</span>
            </div>
            <ul className="space-y-2 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  <span className="font-mono text-slate-800">android/app/build.gradle.kts</span>{' '}
                  loads git-ignored <span className="font-mono text-slate-800">android/key.properties</span> safely and enforces release signing in CI.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  <span className="font-mono text-slate-800">lib/config/app_config.dart</span>{' '}
                  injects public client config via <span className="font-mono text-slate-800">--dart-define</span> with zero hardcoded secrets.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  <span className="font-mono text-slate-800">pubspec.yaml</span>{' '}
                  sets <span className="font-mono text-slate-800">version: 1.0.0+1</span> and supports CI <span className="font-mono text-slate-800">--build-name</span> / <span className="font-mono text-slate-800">--build-number</span> overrides.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
