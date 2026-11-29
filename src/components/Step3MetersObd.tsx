import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  CircleDot,
  Gauge,
  LayoutGrid,
} from 'lucide-react';
import {
  ObdDtcEntry,
  Step1IntakeState,
  Step3MetersState,
  TyreConditionReading,
  TyrePositionId,
} from '../types/pdi';
import {
  analyzePaintPanel,
  analyzeTyreReading,
  METAL_BODY_PANELS,
  TYRE_POSITIONS,
} from '../data/metersConfig';
import { PaintGaugeCard } from './PaintGaugeCard';
import { TyreMatrixCard } from './TyreMatrixCard';
import { BatteryObdCard } from './BatteryObdCard';

type Step3Tab = 'paint' | 'tyres' | 'battery_obd' | 'all';

interface Step3MetersObdProps {
  intakeState: Step1IntakeState;
  metersState: Step3MetersState;
  onBackToStep2: () => void;
  onProceedToStep4: () => void;
  onUpdatePaint: (
    panelId: string,
    zone: 'top' | 'mid' | 'low',
    value: string
  ) => void;
  onUpdateTyre: <K extends keyof TyreConditionReading>(
    position: TyrePositionId,
    field: K,
    value: TyreConditionReading[K]
  ) => void;
  onUpdateBatteryMetric: (
    field: 'restingVoltageV' | 'loadSohPercent' | 'chargingVoltageV',
    value: string
  ) => void;
  onToggleZeroDtcs: (enabled: boolean) => void;
  onAddDtc: (entry: Omit<ObdDtcEntry, 'id'>) => void;
  onRemoveDtc: (id: string) => void;
}

export function Step3MetersObd({
  intakeState,
  metersState,
  onBackToStep2,
  onProceedToStep4,
  onUpdatePaint,
  onUpdateTyre,
  onUpdateBatteryMetric,
  onToggleZeroDtcs,
  onAddDtc,
  onRemoveDtc,
}: Step3MetersObdProps) {
  const [activeTab, setActiveTab] = useState<Step3Tab>('paint');

  const stats = useMemo(() => {
    let paintLogged = 0;
    let paintAlerts = 0;
    for (const panel of METAL_BODY_PANELS) {
      const a = analyzePaintPanel(metersState.paint[panel.id]);
      if (a.mean !== null) paintLogged += 1;
      if (a.status === 'Repaint / Filler Alert') paintAlerts += 1;
    }

    let tyresLogged = 0;
    let tyreFlags = 0;
    for (const pos of TYRE_POSITIONS) {
      const a = analyzeTyreReading(metersState.tyres[pos.id]);
      if (a.isComplete) tyresLogged += 1;
      if (a.isFlagged) tyreFlags += 1;
    }

    const dtcCount = metersState.batteryObd.zeroDtcsFound
      ? 0
      : metersState.batteryObd.dtcs.length;
    const obdSummary = metersState.batteryObd.zeroDtcsFound
      ? '0 DTCs Verified'
      : `${dtcCount} ${dtcCount === 1 ? 'DTC' : 'DTCs'}`;

    return {
      paintLogged,
      paintAlerts,
      tyresLogged,
      tyreFlags,
      dtcCount,
      obdSummary,
    };
  }, [metersState]);

  const tabItems: Array<{
    id: Step3Tab;
    label: string;
    meta: string;
    hasAlert?: boolean;
    Icon: typeof Gauge;
  }> = [
    {
      id: 'paint',
      label: 'Paint Gauge (µm)',
      meta:
        stats.paintAlerts > 0
          ? `${stats.paintLogged}/11 · ${stats.paintAlerts} alert`
          : `${stats.paintLogged}/11`,
      hasAlert: stats.paintAlerts > 0,
      Icon: Gauge,
    },
    {
      id: 'tyres',
      label: 'Tyre Matrix',
      meta:
        stats.tyreFlags > 0
          ? `${stats.tyresLogged}/5 · ${stats.tyreFlags} flagged`
          : `${stats.tyresLogged}/5`,
      hasAlert: stats.tyreFlags > 0,
      Icon: CircleDot,
    },
    {
      id: 'battery_obd',
      label: 'Battery & OBD',
      meta: stats.obdSummary,
      hasAlert:
        !metersState.batteryObd.zeroDtcsFound && stats.dtcCount > 0,
      Icon: BatteryCharging,
    },
    {
      id: 'all',
      label: 'All Sections',
      meta: 'Full view',
      Icon: LayoutGrid,
    },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Step 3 of 5</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-700">
              {intakeState.vehicle.make} {intakeState.vehicle.model}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-600">
              {intakeState.vehicle.vinNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-blue-700">
              {intakeState.vehicle.powertrain}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
            Meters &amp; OBD Diagnostics
          </h1>

          {/* Clean unboxed telemetry summary */}
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums text-slate-600">
            <span>
              Paint:{' '}
              <strong className="text-slate-900">{stats.paintLogged}/11</strong>
              {stats.paintAlerts > 0 && (
                <span className="text-red-700 font-semibold">
                  {' '}
                  ({stats.paintAlerts} alert)
                </span>
              )}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              Tyres:{' '}
              <strong className="text-slate-900">{stats.tyresLogged}/5</strong>
              {stats.tyreFlags > 0 && (
                <span className="text-red-700 font-semibold">
                  {' '}
                  ({stats.tyreFlags} flagged)
                </span>
              )}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span
              className={
                metersState.batteryObd.zeroDtcsFound
                  ? 'text-emerald-700 font-semibold'
                  : stats.dtcCount > 0
                    ? 'text-amber-700 font-semibold'
                    : 'text-slate-600'
              }
            >
              OBD: {stats.obdSummary}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToStep2}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Step 2 Panels</span>
          </button>

          <button
            type="button"
            onClick={onProceedToStep4}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
          >
            <span>Proceed to Road Trial</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Section Tabs Bar */}
      <div
        role="tablist"
        aria-label="Meters and OBD diagnostic sections"
        className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-2 p-1.5 rounded-2xl bg-slate-200/65 border border-slate-200"
      >
        {tabItems.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.Icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[52px] px-3.5 py-2.5 rounded-xl text-left transition-all flex items-center gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isActive
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <span
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'bg-white/70 text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs sm:text-sm font-semibold leading-tight truncate">
                  {tab.label}
                </span>
                <span
                  className={`block text-[11px] font-mono tabular-nums truncate mt-0.5 ${
                    tab.hasAlert
                      ? 'text-red-700 font-semibold'
                      : 'text-slate-500'
                  }`}
                >
                  {tab.meta}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Section Card(s) */}
      <div className="mt-6 space-y-6">
        {(activeTab === 'paint' || activeTab === 'all') && (
          <PaintGaugeCard
            paintReadings={metersState.paint}
            onUpdateReading={onUpdatePaint}
          />
        )}

        {(activeTab === 'tyres' || activeTab === 'all') && (
          <TyreMatrixCard
            tyres={metersState.tyres}
            onUpdateTyre={onUpdateTyre}
          />
        )}

        {(activeTab === 'battery_obd' || activeTab === 'all') && (
          <BatteryObdCard
            batteryObd={metersState.batteryObd}
            step1BaselineVoltageV={intakeState.baselineVoltageV}
            powertrain={intakeState.vehicle.powertrain}
            onUpdateMetric={onUpdateBatteryMetric}
            onToggleZeroDtcs={onToggleZeroDtcs}
            onAddDtc={onAddDtc}
            onRemoveDtc={onRemoveDtc}
          />
        )}
      </div>

      {/* Linear Section Stepper Footer (when in single-tab view) */}
      {activeTab !== 'all' && (
        <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
          {activeTab === 'paint' ? (
            <button
              type="button"
              onClick={onBackToStep2}
              className="min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Step 2 Panels</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                setActiveTab(activeTab === 'tyres' ? 'paint' : 'tyres')
              }
              className="min-h-[44px] px-4 py-2 rounded-lg bg-white border border-slate-300 text-sm font-medium text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>
                {activeTab === 'tyres'
                  ? 'Prev: Paint Gauge'
                  : 'Prev: Tyre Matrix'}
              </span>
            </button>
          )}

          {activeTab !== 'battery_obd' ? (
            <button
              type="button"
              onClick={() => {
                setActiveTab(activeTab === 'paint' ? 'tyres' : 'battery_obd');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer active:scale-[0.98]"
            >
              <span>
                {activeTab === 'paint'
                  ? 'Next: Tyre Tread Matrix'
                  : 'Next: Battery & OBD'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onProceedToStep4}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer active:scale-[0.98]"
            >
              <span>Proceed to Step 4: Road Trial Audio</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </main>
  );
}
