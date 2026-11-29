import { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { PaintPanelReading, PaintStatus } from '../types/pdi';
import { analyzePaintPanel, METAL_BODY_PANELS } from '../data/metersConfig';

interface PaintGaugeCardProps {
  paintReadings: Record<string, PaintPanelReading>;
  onUpdateReading: (
    panelId: string,
    zone: 'top' | 'mid' | 'low',
    value: string
  ) => void;
}

function PaintStatusChip({
  status,
  spotAlert,
}: {
  status: PaintStatus;
  spotAlert: boolean;
}) {
  if (status === 'Factory') {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border whitespace-nowrap ${
          spotAlert
            ? 'bg-amber-50 text-amber-800 border-amber-200'
            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
        }`}
      >
        {spotAlert ? (
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{spotAlert ? 'Factory · Spot Spike' : 'Factory'}</span>
      </span>
    );
  }

  if (status === 'Thick / Polish') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Thick / Polish</span>
      </span>
    );
  }

  if (status === 'Thin Clearcoat') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Thin (&lt;80 µm)</span>
      </span>
    );
  }

  if (status === 'Repaint / Filler Alert') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-red-50 text-red-800 border border-red-200 whitespace-nowrap">
        <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Repaint / Filler Alert</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-500 border border-slate-200 whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Pending</span>
    </span>
  );
}

const micronInputClass =
  'w-full min-h-[42px] px-2.5 py-2 rounded-lg bg-white border border-slate-300 font-mono text-sm tabular-nums text-slate-900 placeholder:text-slate-400 text-right transition-colors focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15';

export function PaintGaugeCard({
  paintReadings,
  onUpdateReading,
}: PaintGaugeCardProps) {
  const summary = useMemo(() => {
    let logged = 0;
    let factory = 0;
    let thick = 0;
    let alerts = 0;
    const panelMeans: number[] = [];

    for (const panel of METAL_BODY_PANELS) {
      const analysis = analyzePaintPanel(paintReadings[panel.id]);
      if (analysis.mean !== null) {
        logged += 1;
        panelMeans.push(analysis.mean);
      }
      if (analysis.status === 'Factory') factory += 1;
      if (analysis.status === 'Thick / Polish') thick += 1;
      if (analysis.status === 'Repaint / Filler Alert') alerts += 1;
    }

    const overallMean =
      panelMeans.length > 0
        ? Math.round(panelMeans.reduce((a, b) => a + b, 0) / panelMeans.length)
        : null;

    return { logged, factory, thick, alerts, overallMean };
  }, [paintReadings]);

  return (
    <section
      aria-labelledby="paint-gauge-heading"
      className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
    >
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-200 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2
              id="paint-gauge-heading"
              className="text-lg font-semibold tracking-tight text-slate-900"
            >
              01. Paint Thickness Gauge Logger (Microns)
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Log Top, Mid, and Low readings (µm) across all 11 metal body panels. Mean and coating status calculate automatically.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
            {summary.logged}/{METAL_BODY_PANELS.length} panels logged
            {summary.overallMean !== null && (
              <>
                {' '}
                · Avg{' '}
                <strong className="text-slate-900 font-semibold">
                  {summary.overallMean} µm
                </strong>
              </>
            )}
          </div>
        </div>

        {/* Clean Threshold Reference Strip */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 pt-1">
          <span>
            <strong className="text-emerald-800 font-semibold">Factory:</strong>{' '}
            <span className="font-mono tabular-nums">80–150 µm</span>
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            <strong className="text-amber-800 font-semibold">
              Thick / Polish:
            </strong>{' '}
            <span className="font-mono tabular-nums">151–220 µm</span>
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            <strong className="text-red-800 font-semibold">
              Repaint / Filler Alert:
            </strong>{' '}
            <span className="font-mono tabular-nums">&gt;220 µm or &lt;70 µm</span>
          </span>
        </div>
      </div>

      {/* Desktop Column Header */}
      <div className="hidden md:grid md:grid-cols-12 gap-3 px-6 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 items-center">
        <div className="col-span-3">Metal Body Panel</div>
        <div className="col-span-2 text-right">Top (µm)</div>
        <div className="col-span-2 text-right">Mid (µm)</div>
        <div className="col-span-2 text-right">Low (µm)</div>
        <div className="col-span-1 text-right">Mean</div>
        <div className="col-span-2 text-right">Status</div>
      </div>

      {/* 11 Metal Body Panels */}
      <div className="divide-y divide-slate-100">
        {METAL_BODY_PANELS.map((panel) => {
          const reading = paintReadings[panel.id] ?? {
            panelId: panel.id,
            top: '',
            mid: '',
            low: '',
          };
          const analysis = analyzePaintPanel(reading);

          const isZoneOutOfRange = (raw: string) => {
            const trimmed = raw.trim();
            if (!trimmed) return false;
            const n = Number(trimmed);
            return !Number.isNaN(n) && (n > 220 || n < 70);
          };

          return (
            <div
              key={panel.id}
              className={`px-5 sm:px-6 py-3.5 transition-colors ${
                analysis.status === 'Repaint / Filler Alert'
                  ? 'bg-red-50/35'
                  : 'hover:bg-slate-50/70'
              }`}
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                {/* Panel Title & Mobile Mean/Status */}
                <div className="md:col-span-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      {panel.label}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {panel.zone} · 3-point sweep
                    </div>
                  </div>
                  <div className="md:hidden flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {analysis.mean !== null ? `${analysis.mean} µm` : '—'}
                    </span>
                    <PaintStatusChip
                      status={analysis.status}
                      spotAlert={analysis.spotAlert}
                    />
                  </div>
                </div>

                {/* Top, Mid, Low Numeric Inputs */}
                <div className="grid grid-cols-3 gap-2.5 md:contents">
                  <div className="md:col-span-2">
                    <label
                      htmlFor={`paint-${panel.id}-top`}
                      className="md:hidden block text-[11px] font-medium text-slate-500 mb-1"
                    >
                      Top (µm)
                    </label>
                    <input
                      id={`paint-${panel.id}-top`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={2000}
                      placeholder="118"
                      aria-label={`${panel.label} Top micron reading`}
                      value={reading.top}
                      onChange={(e) =>
                        onUpdateReading(panel.id, 'top', e.target.value)
                      }
                      className={`${micronInputClass} ${
                        isZoneOutOfRange(reading.top)
                          ? 'border-red-400 bg-red-50/40 text-red-900'
                          : ''
                      }`}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label
                      htmlFor={`paint-${panel.id}-mid`}
                      className="md:hidden block text-[11px] font-medium text-slate-500 mb-1"
                    >
                      Mid (µm)
                    </label>
                    <input
                      id={`paint-${panel.id}-mid`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={2000}
                      placeholder="122"
                      aria-label={`${panel.label} Mid micron reading`}
                      value={reading.mid}
                      onChange={(e) =>
                        onUpdateReading(panel.id, 'mid', e.target.value)
                      }
                      className={`${micronInputClass} ${
                        isZoneOutOfRange(reading.mid)
                          ? 'border-red-400 bg-red-50/40 text-red-900'
                          : ''
                      }`}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label
                      htmlFor={`paint-${panel.id}-low`}
                      className="md:hidden block text-[11px] font-medium text-slate-500 mb-1"
                    >
                      Low (µm)
                    </label>
                    <input
                      id={`paint-${panel.id}-low`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={2000}
                      placeholder="119"
                      aria-label={`${panel.label} Low micron reading`}
                      value={reading.low}
                      onChange={(e) =>
                        onUpdateReading(panel.id, 'low', e.target.value)
                      }
                      className={`${micronInputClass} ${
                        isZoneOutOfRange(reading.low)
                          ? 'border-red-400 bg-red-50/40 text-red-900'
                          : ''
                      }`}
                    />
                  </div>
                </div>

                {/* Desktop Mean */}
                <div className="hidden md:block md:col-span-1 text-right font-mono text-sm font-semibold tabular-nums text-slate-900">
                  {analysis.mean !== null ? `${analysis.mean}` : '—'}
                  {analysis.mean !== null && (
                    <span className="text-[11px] font-normal text-slate-400 ml-0.5">
                      µm
                    </span>
                  )}
                </div>

                {/* Desktop Status Chip */}
                <div className="hidden md:flex md:col-span-2 justify-end">
                  <PaintStatusChip
                    status={analysis.status}
                    spotAlert={analysis.spotAlert}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Tally */}
      <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-600">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-emerald-800 font-medium">
            {summary.factory} Factory
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="text-amber-800 font-medium">
            {summary.thick} Thick/Polish
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="text-red-800 font-medium">
            {summary.alerts} Repaint/Filler Alerts
          </span>
        </div>
        <span className="text-slate-500">Fe/NFe ferrous &amp; aluminum scale</span>
      </div>
    </section>
  );
}
