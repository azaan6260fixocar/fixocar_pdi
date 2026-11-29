import { useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Check,
  CheckCircle2,
  Cpu,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  BatteryObdState,
  DtcStatus,
  ObdDtcEntry,
  PowertrainType,
} from '../types/pdi';
import { assessBaselineVoltage } from '../data/pdiConfig';
import { COMMON_OBD_MODULES } from '../data/metersConfig';

interface BatteryObdCardProps {
  batteryObd: BatteryObdState;
  step1BaselineVoltageV: string;
  powertrain: PowertrainType;
  onUpdateMetric: (
    field: 'restingVoltageV' | 'loadSohPercent' | 'chargingVoltageV',
    value: string
  ) => void;
  onToggleZeroDtcs: (enabled: boolean) => void;
  onAddDtc: (entry: Omit<ObdDtcEntry, 'id'>) => void;
  onRemoveDtc: (id: string) => void;
}

const DTC_STATUS_OPTIONS: DtcStatus[] = ['Active', 'Pending', 'Stored'];

const metricInputClass =
  'w-full min-h-[46px] pl-3.5 pr-12 py-2.5 rounded-lg bg-white border border-slate-300 font-mono text-base font-medium tabular-nums text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15';

function assessSoh(raw: string): {
  tone: 'neutral' | 'healthy' | 'warning' | 'alert';
  text: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { tone: 'neutral', text: 'Healthy delivery battery ≥ 85% SOH' };
  const n = Number(trimmed);
  if (Number.isNaN(n) || n < 0 || n > 100) {
    return { tone: 'alert', text: 'Enter a percentage between 0 and 100%' };
  }
  if (n >= 85) return { tone: 'healthy', text: 'Healthy load capacity (≥85%)' };
  if (n >= 70) return { tone: 'warning', text: 'Marginal SOH (70–84%) — re-test after charge' };
  return { tone: 'alert', text: 'Low SOH (<70%) — request dealer battery replacement' };
}

function assessChargingVoltage(
  raw: string,
  powertrain: PowertrainType
): {
  tone: 'neutral' | 'healthy' | 'warning' | 'alert';
  text: string;
} {
  const sourceName = powertrain === 'EV' ? 'DC-DC converter' : 'Alternator';
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      tone: 'neutral',
      text: `Expected ${sourceName.toLowerCase()} output: 13.8V–14.6V`,
    };
  }
  const n = Number(trimmed);
  if (Number.isNaN(n) || n < 8 || n > 18) {
    return { tone: 'alert', text: 'Enter a valid charging voltage (8.0V–18.0V)' };
  }
  if (n >= 13.7 && n <= 14.7) {
    return { tone: 'healthy', text: `${sourceName} charging output nominal` };
  }
  if (n < 13.7) {
    return { tone: 'alert', text: `Undercharging (<13.7V) — inspect ${sourceName.toLowerCase()}` };
  }
  return { tone: 'warning', text: 'Overcharging (>14.7V) — verify regulator / BMS output' };
}

export function BatteryObdCard({
  batteryObd,
  step1BaselineVoltageV,
  powertrain,
  onUpdateMetric,
  onToggleZeroDtcs,
  onAddDtc,
  onRemoveDtc,
}: BatteryObdCardProps) {
  const [code, setCode] = useState('');
  const [moduleName, setModuleName] = useState(
    powertrain === 'EV' ? 'BMS / HV Battery' : 'ECM / Engine'
  );
  const [status, setStatus] = useState<DtcStatus>('Active');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const restingAssessment = assessBaselineVoltage(batteryObd.restingVoltageV);
  const sohAssessment = assessSoh(batteryObd.loadSohPercent);
  const chargingAssessment = assessChargingVoltage(
    batteryObd.chargingVoltageV,
    powertrain
  );

  const showSyncStep1 =
    step1BaselineVoltageV.trim().length > 0 &&
    step1BaselineVoltageV.trim() !== batteryObd.restingVoltageV.trim();

  const handleSubmitDtc = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanModule = moduleName.trim();

    if (cleanCode.length < 3) {
      setFormError('Enter a valid OBD fault code (e.g. P0300, U0100, B1204).');
      return;
    }
    if (!cleanModule) {
      setFormError('Specify the reporting ECU / module.');
      return;
    }

    setFormError(null);
    onAddDtc({
      code: cleanCode,
      module: cleanModule,
      status,
      note: note.trim(),
    });
    setCode('');
    setNote('');
  };

  const toneTextColor = (tone: 'neutral' | 'healthy' | 'warning' | 'alert') => {
    if (tone === 'healthy') return 'text-emerald-700';
    if (tone === 'warning') return 'text-amber-700';
    if (tone === 'alert') return 'text-red-700';
    return 'text-slate-500';
  };

  return (
    <div className="space-y-6">
      {/* Battery & Multimeter Measurements */}
      <section
        aria-labelledby="battery-multimeter-heading"
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2
              id="battery-multimeter-heading"
              className="text-lg font-semibold tracking-tight text-slate-900 inline-flex items-center gap-2"
            >
              <BatteryCharging
                className="w-5 h-5 text-blue-700 shrink-0"
                aria-hidden="true"
              />
              <span>03. Battery &amp; Multimeter Diagnostics</span>
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Log resting 12V potential, load tester State of Health (SOH), and active{' '}
              {powertrain === 'EV' ? 'DC-DC converter' : 'alternator'} charging voltage.
            </p>
          </div>

          {showSyncStep1 && (
            <button
              type="button"
              onClick={() =>
                onUpdateMetric('restingVoltageV', step1BaselineVoltageV)
              }
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Sync Step 1 ({step1BaselineVoltageV} V)</span>
            </button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Resting Voltage (V) */}
          <div>
            <label
              htmlFor="obd-resting-voltage"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Resting Voltage (V)
            </label>
            <div className="relative">
              <input
                id="obd-resting-voltage"
                type="number"
                inputMode="decimal"
                step="0.01"
                min={6}
                max={18}
                placeholder="12.60"
                value={batteryObd.restingVoltageV}
                onChange={(e) =>
                  onUpdateMetric('restingVoltageV', e.target.value)
                }
                className={metricInputClass}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-semibold text-slate-400">
                V
              </span>
            </div>
            <p
              className={`mt-1.5 text-xs ${
                restingAssessment.status === 'healthy'
                  ? 'text-emerald-700 font-medium'
                  : restingAssessment.status === 'critical_low' ||
                      restingAssessment.status === 'invalid'
                    ? 'text-red-700 font-medium'
                    : restingAssessment.status === 'low' ||
                        restingAssessment.status === 'high'
                      ? 'text-amber-700 font-medium'
                      : 'text-slate-500'
              }`}
            >
              {restingAssessment.label} · 12.4V–12.7V ref
            </p>
          </div>

          {/* Load / SOH (%) */}
          <div>
            <label
              htmlFor="obd-load-soh"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Load / State of Health (SOH)
            </label>
            <div className="relative">
              <input
                id="obd-load-soh"
                type="number"
                inputMode="numeric"
                step="1"
                min={0}
                max={100}
                placeholder="96"
                value={batteryObd.loadSohPercent}
                onChange={(e) =>
                  onUpdateMetric('loadSohPercent', e.target.value)
                }
                className={metricInputClass}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-semibold text-slate-400">
                %
              </span>
            </div>
            <p
              className={`mt-1.5 text-xs ${
                sohAssessment.tone !== 'neutral' ? 'font-medium ' : ''
              }${toneTextColor(sohAssessment.tone)}`}
            >
              {sohAssessment.text}
            </p>
          </div>

          {/* Charging / Alternator Voltage (V) */}
          <div>
            <label
              htmlFor="obd-charging-voltage"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              {powertrain === 'EV'
                ? 'Charging / DC-DC Voltage (V)'
                : 'Charging / Alternator Voltage (V)'}
            </label>
            <div className="relative">
              <input
                id="obd-charging-voltage"
                type="number"
                inputMode="decimal"
                step="0.01"
                min={8}
                max={18}
                placeholder="14.20"
                value={batteryObd.chargingVoltageV}
                onChange={(e) =>
                  onUpdateMetric('chargingVoltageV', e.target.value)
                }
                className={metricInputClass}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-semibold text-slate-400">
                V
              </span>
            </div>
            <p
              className={`mt-1.5 text-xs ${
                chargingAssessment.tone !== 'neutral' ? 'font-medium ' : ''
              }${toneTextColor(chargingAssessment.tone)}`}
            >
              {chargingAssessment.text}
            </p>
          </div>
        </div>
      </section>

      {/* OBD2 Scanner & DTC Fault Code Logger */}
      <section
        aria-labelledby="obd-dtc-heading"
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h3
              id="obd-dtc-heading"
              className="text-lg font-semibold tracking-tight text-slate-900 inline-flex items-center gap-2"
            >
              <Cpu className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
              <span>OBD2 Scanner &amp; DTC Fault Codes</span>
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Record active, pending, or stored diagnostic trouble codes, or confirm a clean full-system scan.
            </p>
          </div>

          {/* Toggle: "0 DTCs Found" */}
          <button
            type="button"
            role="switch"
            aria-checked={batteryObd.zeroDtcsFound}
            onClick={() => onToggleZeroDtcs(!batteryObd.zeroDtcsFound)}
            className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-3 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              batteryObd.zeroDtcsFound
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
            }`}
          >
            <span>0 DTCs Found</span>
            <span
              aria-hidden="true"
              className={`w-10 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                batteryObd.zeroDtcsFound
                  ? 'bg-emerald-700 justify-end'
                  : 'bg-slate-300 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-sm flex items-center justify-center">
                {batteryObd.zeroDtcsFound && (
                  <Check className="w-3 h-3 text-emerald-700 stroke-[2.75]" />
                )}
              </span>
            </span>
          </button>
        </div>

        {batteryObd.zeroDtcsFound ? (
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-4 py-4 flex items-start gap-3">
            <CheckCircle2
              className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-emerald-900">
                Clean OBD2 Full-System Scan Verified (0 DTCs Found)
              </p>
              <p className="text-xs text-emerald-800/90 mt-0.5">
                All scanned vehicle control modules reported zero active or pending diagnostic trouble codes. Toggle off &ldquo;0 DTCs Found&rdquo; above if you need to log a fault code.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Add DTC Inline Form */}
            <form
              onSubmit={handleSubmitDtc}
              className="rounded-xl bg-slate-50/80 border border-slate-200 p-4 space-y-4"
            >
              <div className="text-xs font-semibold text-slate-700">
                Add Diagnostic Trouble Code (DTC)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-3">
                  <label
                    htmlFor="dtc-code-input"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Fault Code <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="dtc-code-input"
                    type="text"
                    maxLength={10}
                    placeholder="e.g. P0300"
                    value={code}
                    onChange={(e) =>
                      setCode(
                        e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '')
                      )
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-white border border-slate-300 font-mono text-sm uppercase tracking-wider text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>

                <div className="sm:col-span-5">
                  <label
                    htmlFor="dtc-module-input"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Module / ECU <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="dtc-module-input"
                    type="text"
                    list="common-obd-modules"
                    placeholder="e.g. ECM / Engine, BMS, ABS"
                    value={moduleName}
                    onChange={(e) => setModuleName(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
                  />
                  <datalist id="common-obd-modules">
                    {COMMON_OBD_MODULES.map((m) => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                </div>

                <div className="sm:col-span-4">
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    Status
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-white border border-slate-300">
                    {DTC_STATUS_OPTIONS.map((opt) => {
                      const active = status === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setStatus(opt)}
                          className={`min-h-[32px] px-2 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? opt === 'Active'
                                ? 'bg-red-700 text-white'
                                : opt === 'Pending'
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-slate-800 text-white'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                <div className="flex-1">
                  <label
                    htmlFor="dtc-note-input"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Diagnostic Note
                  </label>
                  <input
                    id="dtc-note-input"
                    type="text"
                    maxLength={160}
                    placeholder="e.g. Stored low-voltage wake fault during transport; verify after clear."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Add Fault Code</span>
                </button>
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-700">{formError}</p>
              )}
            </form>

            {/* Logged DTC List */}
            <div>
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                <span className="text-xs font-semibold text-slate-700">
                  Logged Fault Codes
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {batteryObd.dtcs.length}{' '}
                  {batteryObd.dtcs.length === 1 ? 'code' : 'codes'}
                </span>
              </div>

              {batteryObd.dtcs.length === 0 ? (
                <p className="py-4 text-xs text-slate-500">
                  No fault codes added yet. Add any scanned DTCs above, or toggle{' '}
                  <strong className="text-slate-700">0 DTCs Found</strong> if the OBD2 scan came back clean.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {batteryObd.dtcs.map((entry) => (
                    <div
                      key={entry.id}
                      className="py-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`mt-0.5 px-2.5 py-1 rounded-md font-mono text-xs font-bold tracking-wider border shrink-0 ${
                            entry.status === 'Active'
                              ? 'bg-red-50 text-red-800 border-red-200'
                              : entry.status === 'Pending'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-slate-100 text-slate-800 border-slate-200'
                          }`}
                        >
                          {entry.code}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                            <span className="font-semibold text-slate-900">
                              {entry.module}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span
                              className={`text-xs font-semibold inline-flex items-center gap-1 ${
                                entry.status === 'Active'
                                  ? 'text-red-700'
                                  : entry.status === 'Pending'
                                    ? 'text-amber-700'
                                    : 'text-slate-600'
                              }`}
                            >
                              {entry.status === 'Active' ? (
                                <ShieldAlert
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                              ) : entry.status === 'Pending' ? (
                                <AlertTriangle
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                              ) : null}
                              <span>{entry.status}</span>
                            </span>
                          </div>
                          {entry.note ? (
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                              {entry.note}
                            </p>
                          ) : (
                            <p className="text-xs text-slate-400 italic mt-0.5">
                              No diagnostic note
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveDtc(entry.id)}
                        aria-label={`Remove fault code ${entry.code}`}
                        className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-700 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
