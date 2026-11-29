import { ArrowLeft, Sparkles } from 'lucide-react';

export type ActiveStep = 1 | 2 | 3 | 4 | 5;

interface TopBarProps {
  activeStep: ActiveStep;
  step1Ready: boolean;
  onSelectStep: (step: ActiveStep) => void;
  onQuickFillSample: () => void;
  onBackToQueue?: () => void;
}

const STEP_LINKS: Array<{ step: ActiveStep; label: string }> = [
  { step: 1, label: '1. Intake' },
  { step: 2, label: '2. Inspect' },
  { step: 3, label: '3. Meters' },
  { step: 4, label: '4. Audio' },
  { step: 5, label: '5. Report' },
];

export function TopBar({
  activeStep,
  step1Ready,
  onSelectStep,
  onQuickFillSample,
  onBackToQueue,
}: TopBarProps) {
  return (
    <header className="relative lg:sticky lg:top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark / queue return */}
        <button
          type="button"
          onClick={() => (onBackToQueue ? onBackToQueue() : onSelectStep(1))}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded cursor-pointer"
        >
          {onBackToQueue && (
            <ArrowLeft className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
          )}
          <span>BayCheck PDI</span>
        </button>

        {/* Zone 2: Concise single-line step links */}
        <nav
          aria-label="Inspection workflow steps"
          className="hidden md:flex items-center gap-6 text-sm"
        >
          {STEP_LINKS.map((item) => {
            const isCurrent = item.step === activeStep;
            const isUnlocked = item.step === 1 || step1Ready;

            return (
              <button
                key={item.step}
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelectStep(item.step)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`py-1 font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded ${
                  isCurrent
                    ? 'text-blue-700 border-b-2 border-blue-700'
                    : isUnlocked
                      ? 'text-slate-600 hover:text-slate-900 cursor-pointer'
                      : 'text-slate-400 cursor-not-allowed'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary quick-fill action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onQuickFillSample}
            className="min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Quick Fill Sample</span>
          </button>
        </div>
      </div>
    </header>
  );
}
