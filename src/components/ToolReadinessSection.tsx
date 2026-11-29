import {
  AlertTriangle,
  BatteryCharging,
  Check,
  CheckCircle2,
  Fuel,
  Info,
  Settings2,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import {
  PowertrainType,
  ToolId,
  ToolReadinessState,
  VoltageAssessment,
} from '../types/pdi';
import { POWERTRAIN_PROTOCOLS, TOOL_CHECKLIST_ITEMS } from '../data/pdiConfig';

interface ToolReadinessSectionProps {
  tools: ToolReadinessState;
  toolsCompleted: number;
  toolsTotal: number;
  baselineVoltageV: string;
  voltageAssessment: VoltageAssessment;
  powertrain: PowertrainType;
  onToggleTool: (id: ToolId) => void;
  onToggleAllTools: (checked: boolean) => void;
  onVoltageChange: (value: string) => void;
}

export function ToolReadinessSection({
  tools,
  toolsCompleted,
  toolsTotal,
  baselineVoltageV,
  voltageAssessment,
  powertrain,
  onToggleTool,
  onToggleAllTools,
  onVoltageChange,
}: ToolReadinessSectionProps) {
  const allToolsChecked = toolsCompleted === toolsTotal;
  const protocol = POWERTRAIN_PROTOCOLS[powertrain];
  const isEv = powertrain === 'EV';

  // Position indicator on a 11.4V to 13.4V visual voltage band
  const markerPercent =
    voltageAssessment.numericValue !== null
      ? Math.max(
          2,
          Math.min(98, ((voltageAssessment.numericValue - 11.4) / (13.4 - 11.4)) * 100)
        )
      : null;

  const statusTone = (() => {
    switch (voltageAssessment.status) {
      case 'healthy':
        return {
          text: 'text-emerald-700',
          border: 'border-emerald-200',
          bg: 'bg-emerald-50/70',
          Icon: CheckCircle2,
        };
      case 'low':
      case 'high':
        return {
          text: 'text-amber-800',
          border: 'border-amber-200',
          bg: 'bg-amber-50/70',
          Icon: AlertTriangle,
        };
      case 'critical_low':
      case 'invalid':
        return {
          text: 'text-red-700',
          border: 'border-red-200',
          bg: 'bg-red-50/70',
          Icon: ShieldAlert,
        };
      default:
        return {
          text: 'text-slate-600',
          border: 'border-slate-200',
          bg: 'bg-slate-50',
          Icon: Info,
        };
    }
  })();

  const VoltageIcon = statusTone.Icon;
  const PowertrainIcon =
    powertrain === 'EV' ? Zap : powertrain === 'AMT' ? Settings2 : Fuel;

  return (
    <div className="space-y-6">
      {/* Tool Checklist & Baseline Voltage Panel */}
      <section
        id="section-tool-readiness"
        aria-labelledby="tool-readiness-heading"
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2
              id="tool-readiness-heading"
              className="text-lg font-semibold tracking-tight text-slate-900"
            >
              02. Tool Readiness &amp; Baseline
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Confirm diagnostic kit calibration and log resting 12V battery voltage.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToggleAllTools(!allToolsChecked)}
            className="min-h-[36px] px-2.5 py-1 text-xs font-medium text-blue-700 hover:text-blue-900 hover:bg-blue-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {allToolsChecked ? 'Clear all' : 'Mark all ready'}
          </button>
        </div>

        {/* Progress meta line */}
        <div className="pt-3.5 pb-2 flex items-center justify-between text-xs text-slate-500">
          <span>Diagnostic Instrument Checklist</span>
          <span className="font-mono tabular-nums text-slate-700 font-medium">
            {toolsCompleted}/{toolsTotal} ready
          </span>
        </div>

        {/* 5 Ergonomic Checklist Toggle Rows */}
        <div className="divide-y divide-slate-100">
          {TOOL_CHECKLIST_ITEMS.map((item) => {
            const isChecked = tools[item.id];
            return (
              <button
                key={item.id}
                type="button"
                role="switch"
                aria-checked={isChecked}
                onClick={() => onToggleTool(item.id)}
                className="w-full min-h-[60px] py-3 px-2 -mx-2 rounded-lg hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <div className="min-w-0 pr-2">
                  <div className="text-sm font-medium text-slate-900 leading-snug">
                    {item.name}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {item.spec}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-xs font-medium tabular-nums ${
                      isChecked ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {isChecked ? 'Ready' : 'Pending'}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                      isChecked ? 'bg-blue-700 justify-end' : 'bg-slate-200 justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm flex items-center justify-center">
                      {isChecked && (
                        <Check className="w-3 h-3 text-blue-700 stroke-[2.75]" />
                      )}
                    </span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Baseline 12V Battery Resting Voltage */}
        <div id="section-baseline-voltage" className="mt-5 pt-5 border-t border-slate-200">
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <label
              htmlFor="pdi-baseline-voltage"
              className="text-sm font-semibold text-slate-900 inline-flex items-center gap-1.5"
            >
              <BatteryCharging className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
              <span>Baseline 12V Battery Resting Voltage</span>
              <span className="text-red-600">*</span>
            </label>
            <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
              Ref: 12.4V–12.7V
            </span>
          </div>

          <p className="text-xs text-slate-500 mb-3">
            Measure across 12V terminals with ignition off (~12.4V–12.7V healthy resting).
          </p>

          <div className="relative">
            <input
              id="pdi-baseline-voltage"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="6"
              max="18"
              placeholder="12.60"
              value={baselineVoltageV}
              onChange={(e) => onVoltageChange(e.target.value)}
              className="w-full min-h-[48px] pl-4 pr-12 py-2.5 rounded-lg bg-white border border-slate-300 font-mono text-base font-medium tabular-nums text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-mono text-sm font-semibold text-slate-500">
              V
            </span>
          </div>

          {/* Healthy Band Scale Bar */}
          <div className="mt-3">
            <div className="relative h-2 rounded-full bg-slate-100 overflow-hidden">
              {/* Low zone 11.4V to 12.4V (0% - 50%) */}
              <div className="absolute inset-y-0 left-0 w-[30%] bg-red-200/80" />
              <div className="absolute inset-y-0 left-[30%] w-[20%] bg-amber-200/90" />
              {/* Healthy resting zone 12.4V to 12.79V (50% - 70%) */}
              <div className="absolute inset-y-0 left-[50%] w-[20%] bg-emerald-500/75" />
              {/* Elevated zone >12.8V (70% - 100%) */}
              <div className="absolute inset-y-0 left-[70%] w-[30%] bg-amber-200/75" />

              {markerPercent !== null && (
                <div
                  style={{ left: `${markerPercent}%` }}
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-4 rounded-sm bg-slate-900 ring-2 ring-white transition-transform"
                />
              )}
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
              <span>11.4V</span>
              <span className="text-emerald-700 font-medium">12.4V – 12.7V healthy</span>
              <span>13.4V</span>
            </div>
          </div>

          {/* Explicit Status Feedback (Text + Icon, never color alone) */}
          <div
            className={`mt-3 rounded-lg border px-3.5 py-2.5 flex items-start gap-2.5 ${statusTone.bg} ${statusTone.border}`}
          >
            <VoltageIcon
              className={`w-4 h-4 mt-0.5 shrink-0 ${statusTone.text}`}
              aria-hidden="true"
            />
            <div className="text-xs leading-relaxed">
              <span className={`font-semibold ${statusTone.text}`}>
                {voltageAssessment.label}:
              </span>{' '}
              <span className="text-slate-700">{voltageAssessment.detail}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Powertrain Mode Card (EV vs ICE / AMT) */}
      <section
        aria-labelledby="powertrain-mode-heading"
        className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
          isEv
            ? 'bg-emerald-50/40 border-emerald-200'
            : 'bg-slate-50/80 border-slate-200'
        }`}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200/80">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isEv
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-900 text-white'
              }`}
            >
              <PowertrainIcon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Active Powertrain Protocol</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-slate-700">
                  {protocol.shortLabel}
                </span>
              </div>
              <h3
                id="powertrain-mode-heading"
                className="text-base font-semibold text-slate-900 mt-0.5"
              >
                {protocol.modeTitle}
              </h3>
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-600 mt-3.5 leading-relaxed">
          {protocol.subtitle}
        </p>

        <div className="mt-4">
          <div className="text-xs font-semibold text-slate-700 mb-2.5">
            {protocol.focusHeading}
          </div>
          <ul className="space-y-2.5">
            {protocol.checks.map((check) => (
              <li
                key={check.title}
                className="flex items-start gap-2.5 text-sm leading-snug"
              >
                <span
                  aria-hidden="true"
                  className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                    isEv ? 'bg-emerald-700' : 'bg-blue-700'
                  }`}
                />
                <div>
                  <span className="font-medium text-slate-900">{check.title}</span>
                  <span className="text-slate-600"> — {check.detail}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 pt-3.5 border-t border-slate-200/80 text-xs text-slate-600 flex items-start gap-2">
          <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{protocol.safetyNote}</span>
        </div>
      </section>
    </div>
  );
}
