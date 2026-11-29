import { ArrowRight, CheckCircle2, Lock } from 'lucide-react';
import { MissingRequirement, Step1ValidationSummary } from '../types/pdi';

interface ReadinessGateCardProps {
  validation: Step1ValidationSummary;
  onProceed: () => void;
  onJumpToRequirement: (section: MissingRequirement['section']) => void;
}

export function ReadinessGateCard({
  validation,
  onProceed,
  onJumpToRequirement,
}: ReadinessGateCardProps) {
  const {
    isReady,
    vehicleFieldsCompleted,
    vehicleFieldsTotal,
    toolsCompleted,
    toolsTotal,
    hasPhoto,
    hasValidVoltage,
    missingRequirements,
  } = validation;

  const completedGates =
    (vehicleFieldsCompleted === vehicleFieldsTotal ? 1 : 0) +
    (hasPhoto ? 1 : 0) +
    (toolsCompleted === toolsTotal ? 1 : 0) +
    (hasValidVoltage ? 1 : 0);

  return (
    <>
      {/* Main Readiness Summary & CTA Card */}
      <section
        aria-labelledby="readiness-gate-heading"
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6"
      >
        <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-slate-200">
          <h3
            id="readiness-gate-heading"
            className="text-base font-semibold text-slate-900"
          >
            Step 1 Completion Gate
          </h3>
          <span
            className={`text-xs font-mono tabular-nums font-medium ${
              isReady ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            {completedGates}/4 checks passed
          </span>
        </div>

        {/* 4 Gate Lines */}
        <ul className="py-4 space-y-2.5 text-sm">
          <li className="flex items-center justify-between gap-3">
            <span className="text-slate-700">Vehicle &amp; customer fields</span>
            <span
              className={`font-mono text-xs tabular-nums font-medium ${
                vehicleFieldsCompleted === vehicleFieldsTotal
                  ? 'text-emerald-700'
                  : 'text-slate-500'
              }`}
            >
              {vehicleFieldsCompleted}/{vehicleFieldsTotal}
            </span>
          </li>
          <li className="flex items-center justify-between gap-3">
            <span className="text-slate-700">VIN / odometer photo</span>
            <span
              className={`text-xs font-medium ${
                hasPhoto ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {hasPhoto ? 'Attached' : 'Missing'}
            </span>
          </li>
          <li className="flex items-center justify-between gap-3">
            <span className="text-slate-700">Diagnostic tools verified</span>
            <span
              className={`font-mono text-xs tabular-nums font-medium ${
                toolsCompleted === toolsTotal
                  ? 'text-emerald-700'
                  : 'text-slate-500'
              }`}
            >
              {toolsCompleted}/{toolsTotal}
            </span>
          </li>
          <li className="flex items-center justify-between gap-3">
            <span className="text-slate-700">Baseline 12V resting voltage</span>
            <span
              className={`text-xs font-medium ${
                hasValidVoltage ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {hasValidVoltage ? 'Logged' : 'Required'}
            </span>
          </li>
        </ul>

        {/* Missing requirements interactive hint */}
        {!isReady && missingRequirements.length > 0 && (
          <div className="mb-4 pt-3.5 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-600 mb-2">
              Complete the following to unlock Panel Capture:
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
              {missingRequirements.slice(0, 6).map((req) => (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => onJumpToRequirement(req.section)}
                  className="text-slate-600 hover:text-blue-700 underline decoration-slate-300 hover:decoration-blue-700 underline-offset-2 transition-colors cursor-pointer text-left"
                >
                  {req.label}
                </button>
              ))}
              {missingRequirements.length > 6 && (
                <span className="text-slate-400">
                  +{missingRequirements.length - 6} more fields
                </span>
              )}
            </div>
          </div>
        )}

        {isReady && (
          <div className="mb-4 pt-3.5 border-t border-slate-100 flex items-center gap-2 text-xs text-emerald-700 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>All Step 1 prerequisites verified. Ready for Panel Capture.</span>
          </div>
        )}

        {/* Primary Desktop / Inline CTA */}
        <button
          type="button"
          disabled={!isReady}
          onClick={onProceed}
          className={`w-full min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
            isReady
              ? 'bg-blue-700 hover:bg-blue-800 text-white shadow-sm cursor-pointer active:scale-[0.99]'
              : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
          }`}
        >
          {!isReady && <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />}
          <span>Proceed to Panel Capture</span>
          {isReady && <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
        </button>
      </section>

      {/* Compact Mobile Thumb-Zone Sticky Bar (< lg only, ~8% viewport height) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2.5">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-900 truncate">
              {isReady ? 'Step 1 Ready' : `${completedGates}/4 Gates Passed`}
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              {isReady
                ? 'Proceed to exterior panels'
                : `${missingRequirements.length} ${missingRequirements.length === 1 ? 'item' : 'items'} remaining`}
            </div>
          </div>
          <button
            type="button"
            disabled={!isReady}
            onClick={onProceed}
            className={`min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
              isReady
                ? 'bg-blue-700 hover:bg-blue-800 text-white cursor-pointer active:scale-[0.98]'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
          >
            <span>Proceed to Panel Capture</span>
            {isReady ? (
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </>
  );
}
