import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock,
} from 'lucide-react';
import {
  PanelGroupId,
  PanelStatus,
  PowertrainType,
  Step2PanelsState,
} from '../types/pdi';
import {
  getGroupLabel,
  getPanelLabel,
  getPanelStatus,
  PANEL_GROUPS,
  TWENTY_TWO_PANELS,
} from '../data/panelsConfig';

interface PanelChecklistSidebarProps {
  powertrain: PowertrainType;
  panelsState: Step2PanelsState;
  selectedPanelId: string;
  onSelectPanel: (panelId: string) => void;
}

type StatusFilter = 'All' | PanelStatus;

export function PanelStatusBadge({ status }: { status: PanelStatus }) {
  if (status === 'Clean') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>Clean</span>
      </span>
    );
  }
  if (status === 'Flagged') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-red-50 text-red-800 border border-red-200 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>Flagged</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap shrink-0">
      <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>Pending</span>
    </span>
  );
}

export function PanelChecklistSidebar({
  powertrain,
  panelsState,
  selectedPanelId,
  onSelectPanel,
}: PanelChecklistSidebarProps) {
  const [groupFilter, setGroupFilter] = useState<'all' | PanelGroupId>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');

  const countsByStatus = useMemo(() => {
    let pending = 0;
    let clean = 0;
    let flagged = 0;

    for (const panel of TWENTY_TWO_PANELS) {
      const status = getPanelStatus(panelsState[panel.id]);
      if (status === 'Clean') clean += 1;
      else if (status === 'Flagged') flagged += 1;
      else pending += 1;
    }
    return { pending, clean, flagged };
  }, [panelsState]);

  const groupedVisiblePanels = useMemo(() => {
    return PANEL_GROUPS.filter(
      (g) => groupFilter === 'all' || g.id === groupFilter
    )
      .map((group) => {
        const items = TWENTY_TWO_PANELS.filter((panel) => {
          if (panel.group !== group.id) return false;
          if (statusFilter === 'All') return true;
          return getPanelStatus(panelsState[panel.id]) === statusFilter;
        });
        return { group, items };
      })
      .filter((entry) => entry.items.length > 0);
  }, [groupFilter, statusFilter, panelsState]);

  return (
    <section
      aria-labelledby="panel-checklist-heading"
      className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
    >
      {/* Checklist Header */}
      <div className="p-5 pb-4 border-b border-slate-200 space-y-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2
              id="panel-checklist-heading"
              className="text-base font-semibold text-slate-900"
            >
              22-Panel Guided Checklist
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {powertrain === 'EV'
                ? 'EV powertrain & underbody battery labels active'
                : powertrain === 'AMT'
                  ? 'ICE / AMT engine & actuator labels active'
                  : 'ICE engine bay & underbody labels active'}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap shrink-0">
            {countsByStatus.clean + countsByStatus.flagged}/22 done
          </span>
        </div>

        {/* Status Filter Segmented Bar */}
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
          {(
            [
              { key: 'All', label: 'All', count: 22 },
              { key: 'Pending', label: 'Pending', count: countsByStatus.pending },
              { key: 'Clean', label: 'Clean', count: countsByStatus.clean },
              { key: 'Flagged', label: 'Flagged', count: countsByStatus.flagged },
            ] as Array<{ key: StatusFilter; label: string; count: number }>
          ).map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`min-h-[36px] px-2 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}{' '}
                <span className="font-mono tabular-nums text-[11px] opacity-75">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Zone / Group Filter Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 -mx-1 px-1">
          <button
            type="button"
            onClick={() => setGroupFilter('all')}
            className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              groupFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
            }`}
          >
            All Zones
          </button>
          {PANEL_GROUPS.map((group) => {
            const active = groupFilter === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setGroupFilter(group.id)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                {group.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped 22-Panel List */}
      <div className="lg:max-h-[calc(100vh-270px)] lg:overflow-y-auto divide-y divide-slate-200">
        {groupedVisiblePanels.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              No panels match this filter
            </p>
            <button
              type="button"
              onClick={() => {
                setGroupFilter('all');
                setStatusFilter('All');
              }}
              className="mt-2 text-xs font-medium text-blue-700 hover:text-blue-900 underline underline-offset-2 cursor-pointer"
            >
              Reset checklist filters
            </button>
          </div>
        ) : (
          groupedVisiblePanels.map(({ group, items }) => {
            const groupCompleteCount = items.filter(
              (item) => getPanelStatus(panelsState[item.id]) !== 'Pending'
            ).length;

            return (
              <div key={group.id}>
                {/* Sticky Group Divider */}
                <div className="px-5 py-2.5 bg-slate-50/90 border-b border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    {getGroupLabel(group, powertrain)}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500">
                    {groupCompleteCount}/{items.length}
                  </span>
                </div>

                {/* Panel Rows */}
                <div className="divide-y divide-slate-100">
                  {items.map((panel) => {
                    const record = panelsState[panel.id];
                    const status = getPanelStatus(record);
                    const photoCount = record?.photos.length ?? 0;
                    const videoCount = record?.videos.length ?? 0;
                    const defectCount = record?.imperfections.length ?? 0;
                    const isSelected = panel.id === selectedPanelId;

                    return (
                      <button
                        key={panel.id}
                        type="button"
                        onClick={() => onSelectPanel(panel.id)}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`w-full min-h-[64px] px-5 py-3 text-left transition-colors flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
                          isSelected
                            ? 'bg-blue-50/75'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-mono text-xs tabular-nums shrink-0 ${
                                isSelected
                                  ? 'text-blue-700 font-semibold'
                                  : 'text-slate-400'
                              }`}
                            >
                              {String(panel.order).padStart(2, '0')}
                            </span>
                            <span
                              className={`text-sm font-medium truncate ${
                                isSelected ? 'text-blue-950' : 'text-slate-900'
                              }`}
                            >
                              {getPanelLabel(panel, powertrain)}
                            </span>
                          </div>

                          {/* Clean inline media & imperfection counts */}
                          <div className="mt-1 pl-6 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums text-slate-500">
                            <span>
                              {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {videoCount} {videoCount === 1 ? 'video' : 'videos'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                defectCount > 0
                                  ? 'text-red-700 font-semibold'
                                  : undefined
                              }
                            >
                              {defectCount}{' '}
                              {defectCount === 1 ? 'imperfection' : 'imperfections'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <PanelStatusBadge status={status} />
                          <ChevronRight
                            className={`w-4 h-4 shrink-0 ${
                              isSelected ? 'text-blue-700' : 'text-slate-300'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
