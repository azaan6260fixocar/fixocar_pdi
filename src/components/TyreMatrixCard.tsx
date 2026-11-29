import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  SidewallCondition,
  TyreConditionReading,
  TyrePositionId,
} from '../types/pdi';
import {
  analyzeTyreReading,
  SIDEWALL_OPTIONS,
  TYRE_POSITIONS,
} from '../data/metersConfig';

interface TyreMatrixCardProps {
  tyres: Record<TyrePositionId, TyreConditionReading>;
  onUpdateTyre: <K extends keyof TyreConditionReading>(
    position: TyrePositionId,
    field: K,
    value: TyreConditionReading[K]
  ) => void;
}

const cellInputClass =
  'w-full min-h-[42px] px-2.5 py-2 rounded-lg bg-white border border-slate-300 font-mono text-sm tabular-nums text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15';

export function TyreMatrixCard({ tyres, onUpdateTyre }: TyreMatrixCardProps) {
  const summary = useMemo(() => {
    let completed = 0;
    let flagged = 0;
    for (const pos of TYRE_POSITIONS) {
      const analysis = analyzeTyreReading(tyres[pos.id]);
      if (analysis.isComplete) completed += 1;
      if (analysis.isFlagged) flagged += 1;
    }
    return { completed, flagged };
  }, [tyres]);

  return (
    <section
      aria-labelledby="tyre-matrix-heading"
      className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
    >
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-200 space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2
              id="tyre-matrix-heading"
              className="text-lg font-semibold tracking-tight text-slate-900"
            >
              02. Tyre Tread &amp; Condition Matrix
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Measure Inner, Center, and Outer tread depths (mm), DOT manufacturing week/year, cold pressure (PSI), and sidewall integrity.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
            {summary.completed}/{TYRE_POSITIONS.length} logged ·{' '}
            <span
              className={
                summary.flagged > 0
                  ? 'text-red-700 font-semibold'
                  : 'text-emerald-700 font-medium'
              }
            >
              {summary.flagged} flagged
            </span>
          </div>
        </div>
        <p className="text-xs text-slate-500">
          Automatic safety flags trigger on any tread reading below{' '}
          <span className="font-mono font-semibold text-slate-700">3.0 mm</span>{' '}
          or any sidewall marked{' '}
          <span className="font-semibold text-slate-700">Bulge</span> or{' '}
          <span className="font-semibold text-slate-700">Cut</span>.
        </p>
      </div>

      {/* Tyre Rows (FL, FR, RL, RR, Spare) */}
      <div className="divide-y divide-slate-200">
        {TYRE_POSITIONS.map((posMeta) => {
          const reading = tyres[posMeta.id];
          const analysis = analyzeTyreReading(reading);
          const isLowVal = (raw: string) => {
            const trimmed = raw.trim();
            if (!trimmed) return false;
            const num = Number(trimmed);
            return !Number.isNaN(num) && num < 3.0;
          };

          return (
            <div
              key={posMeta.id}
              className={`p-5 sm:px-6 transition-colors ${
                analysis.isFlagged ? 'bg-red-50/40' : 'bg-white'
              }`}
            >
              {/* Row Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-11 h-8 rounded-lg bg-slate-900 text-white font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                    {posMeta.id}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {posMeta.label}
                    </h3>
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span>{posMeta.axle}</span>
                      {analysis.minTreadMm !== null && !reading.notEquipped && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Min tread: {analysis.minTreadMm.toFixed(1)} mm
                          </span>
                        </>
                      )}
                      {analysis.dotDecoded && !reading.notEquipped && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-slate-600">
                            DOT {analysis.dotDecoded}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Status / Alerts + Optional Spare Mobility Kit toggle */}
                <div className="flex flex-wrap items-center gap-2">
                  {posMeta.id === 'Spare' && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTyre(
                          'Spare',
                          'notEquipped',
                          !Boolean(reading.notEquipped)
                        )
                      }
                      className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                        reading.notEquipped
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {reading.notEquipped
                        ? 'Mobility Kit (No Spare)'
                        : 'Mark No Spare / Mobility Kit'}
                    </button>
                  )}

                  {!reading.notEquipped && analysis.lowTreadFlag && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-red-50 text-red-800 border border-red-200 whitespace-nowrap">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Tread &lt; 3.0 mm</span>
                    </span>
                  )}

                  {!reading.notEquipped && analysis.sidewallFlag && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-red-50 text-red-800 border border-red-200 whitespace-nowrap">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Sidewall {reading.sidewall}</span>
                    </span>
                  )}

                  {!reading.notEquipped &&
                    !analysis.isFlagged &&
                    analysis.isComplete && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Pass</span>
                      </span>
                    )}
                </div>
              </div>

              {reading.notEquipped ? (
                <p className="text-xs text-slate-500">
                  Marked as not equipped with a physical spare tyre (vehicle supplied with tyre repair / mobility kit).
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-end">
                  {/* Inner / Center / Outer Tread (mm) */}
                  <div className="lg:col-span-5 grid grid-cols-3 gap-2.5">
                    <div>
                      <label
                        htmlFor={`tyre-${posMeta.id}-inner`}
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        Inner (mm)
                      </label>
                      <input
                        id={`tyre-${posMeta.id}-inner`}
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min={0}
                        max={15}
                        placeholder="7.4"
                        value={reading.innerMm}
                        onChange={(e) =>
                          onUpdateTyre(posMeta.id, 'innerMm', e.target.value)
                        }
                        className={`${cellInputClass} text-right ${
                          isLowVal(reading.innerMm)
                            ? 'border-red-400 bg-red-50/50 text-red-900 font-semibold'
                            : ''
                        }`}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`tyre-${posMeta.id}-center`}
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        Center (mm)
                      </label>
                      <input
                        id={`tyre-${posMeta.id}-center`}
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min={0}
                        max={15}
                        placeholder="7.6"
                        value={reading.centerMm}
                        onChange={(e) =>
                          onUpdateTyre(posMeta.id, 'centerMm', e.target.value)
                        }
                        className={`${cellInputClass} text-right ${
                          isLowVal(reading.centerMm)
                            ? 'border-red-400 bg-red-50/50 text-red-900 font-semibold'
                            : ''
                        }`}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`tyre-${posMeta.id}-outer`}
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        Outer (mm)
                      </label>
                      <input
                        id={`tyre-${posMeta.id}-outer`}
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min={0}
                        max={15}
                        placeholder="7.4"
                        value={reading.outerMm}
                        onChange={(e) =>
                          onUpdateTyre(posMeta.id, 'outerMm', e.target.value)
                        }
                        className={`${cellInputClass} text-right ${
                          isLowVal(reading.outerMm)
                            ? 'border-red-400 bg-red-50/50 text-red-900 font-semibold'
                            : ''
                        }`}
                      />
                    </div>
                  </div>

                  {/* DOT Code & Pressure (PSI) */}
                  <div className="lg:col-span-3 grid grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor={`tyre-${posMeta.id}-dot`}
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        DOT (WWYY)
                      </label>
                      <input
                        id={`tyre-${posMeta.id}-dot`}
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="3426"
                        value={reading.dotCode}
                        onChange={(e) =>
                          onUpdateTyre(
                            posMeta.id,
                            'dotCode',
                            e.target.value.replace(/[^0-9A-Za-z]/g, '').toUpperCase()
                          )
                        }
                        className={`${cellInputClass} uppercase tracking-wider`}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`tyre-${posMeta.id}-psi`}
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        Pressure (PSI)
                      </label>
                      <input
                        id={`tyre-${posMeta.id}-psi`}
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={100}
                        placeholder="35"
                        value={reading.pressurePsi}
                        onChange={(e) =>
                          onUpdateTyre(posMeta.id, 'pressurePsi', e.target.value)
                        }
                        className={`${cellInputClass} text-right`}
                      />
                    </div>
                  </div>

                  {/* Sidewall Condition Segmented Control */}
                  <div className="lg:col-span-4">
                    <span className="block text-[11px] font-medium text-slate-600 mb-1">
                      Sidewall Condition
                    </span>
                    <div
                      role="radiogroup"
                      aria-label={`${posMeta.label} sidewall condition`}
                      className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200"
                    >
                      {SIDEWALL_OPTIONS.map((option: SidewallCondition) => {
                        const selected = reading.sidewall === option;
                        const activeStyle =
                          option === 'OK'
                            ? 'bg-emerald-700 text-white shadow-sm'
                            : 'bg-red-700 text-white shadow-sm';
                        return (
                          <button
                            key={option}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() =>
                              onUpdateTyre(posMeta.id, 'sidewall', option)
                            }
                            className={`min-h-[34px] px-2 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              selected
                                ? activeStyle
                                : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
