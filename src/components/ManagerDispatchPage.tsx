import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Search,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { PdiRequestRecord, UserProfileRecord } from '../types/pdi';
import { ROLE_LABELS } from '../data/rbacSeedData';

interface ManagerDispatchPageProps {
  currentUser: UserProfileRecord;
  requests: PdiRequestRecord[];
  inspectors: UserProfileRecord[];
  onAcceptRequest: (pdiId: string) => void;
  onRejectRequest: (pdiId: string, reason: string) => void;
  onAllotInspector: (pdiId: string, inspector: UserProfileRecord) => void;
  onSignOut: () => void;
}

type ManagerTab = 'pending' | 'accepted' | 'allotted' | 'completed';

export function ManagerDispatchPage({
  currentUser,
  requests,
  inspectors,
  onAcceptRequest,
  onRejectRequest,
  onAllotInspector,
  onSignOut,
}: ManagerDispatchPageProps) {
  const [activeTab, setActiveTab] = useState<ManagerTab>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInspectorMap, setSelectedInspectorMap] = useState<
    Record<string, string>
  >({});
  const [rejectingPdiId, setRejectingPdiId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const activeInspectors = useMemo(
    () =>
      inspectors.filter(
        (u) =>
          u.isActive && (u.role === 'inspector' || u.role === 'technician')
      ),
    [inspectors]
  );

  const workloadByInspector = useMemo(() => {
    const map: Record<string, number> = {};
    for (const req of requests) {
      if (
        req.assignedInspectorId &&
        (req.status === 'Assigned' || req.status === 'In Progress')
      ) {
        map[req.assignedInspectorId] = (map[req.assignedInspectorId] ?? 0) + 1;
      }
    }
    return map;
  }, [requests]);

  const counts = useMemo(
    () => ({
      pending: requests.filter((r) => r.status === 'Requested').length,
      accepted: requests.filter((r) => r.status === 'Accepted').length,
      allotted: requests.filter(
        (r) => r.status === 'Assigned' || r.status === 'In Progress'
      ).length,
      completed: requests.filter((r) => r.status === 'Completed').length,
    }),
    [requests]
  );

  const visibleRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((req) => {
      if (activeTab === 'pending' && req.status !== 'Requested') return false;
      if (activeTab === 'accepted' && req.status !== 'Accepted') return false;
      if (
        activeTab === 'allotted' &&
        req.status !== 'Assigned' &&
        req.status !== 'In Progress'
      ) {
        return false;
      }
      if (activeTab === 'completed' && req.status !== 'Completed') return false;
      if (!q) return true;
      return (
        req.pdiId.toLowerCase().includes(q) ||
        req.customer.customerId.toLowerCase().includes(q) ||
        req.customer.name.toLowerCase().includes(q) ||
        `${req.make} ${req.model}`.toLowerCase().includes(q) ||
        req.dealershipLocation.toLowerCase().includes(q)
      );
    });
  }, [requests, activeTab, searchQuery]);

  const handleAllot = (req: PdiRequestRecord) => {
    const chosenId =
      selectedInspectorMap[req.pdiId] || activeInspectors[0]?.id || '';
    const inspector = activeInspectors.find((i) => i.id === chosenId);
    if (!inspector) return;
    onAllotInspector(req.pdiId, inspector);
    setNotice(
      `${req.pdiId} (${req.make} ${req.model}) allotted to ${inspector.fullName} (${inspector.employeeCode ?? ROLE_LABELS[inspector.role]}).`
    );
  };

  const handleConfirmReject = (pdiId: string) => {
    onRejectRequest(
      pdiId,
      rejectReason.trim() || 'Slot unavailable at requested stockyard'
    );
    setRejectingPdiId(null);
    setRejectReason('');
    setNotice(`Request ${pdiId} declined.`);
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            BayCheck PDI
          </span>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 truncate">
            <span className="font-semibold text-slate-900">
              {currentUser.fullName}
            </span>
            <span aria-hidden="true">·</span>
            <span>Dispatch Manager</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {currentUser.employeeCode}
            </span>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {notice && (
          <div
            role="status"
            className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs sm:text-sm text-blue-900 flex items-center justify-between gap-3"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="pb-5 border-b border-slate-200">
          <div className="text-xs text-slate-500">
            Operations &amp; Allotment · {currentUser.bayZone ?? 'Regional Hub'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Manager Dispatch Console
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Accept incoming customer PDI bookings and allot each job to an active field inspector or technician.
          </p>
        </div>

        {/* Summary KPIs */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Pending Acceptance</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
              {counts.pending}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Ready to Allot</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
              {counts.accepted}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Allotted &amp; In Field</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {counts.allotted}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Completed PDIs</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
              {counts.completed}
            </div>
          </div>
        </section>

        {/* Filter Tabs + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start">
            {(
              [
                { id: 'pending', label: `Pending (${counts.pending})` },
                { id: 'accepted', label: `Ready to Allot (${counts.accepted})` },
                { id: 'allotted', label: `Allotted (${counts.allotted})` },
                { id: 'completed', label: `Completed (${counts.completed})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search PDI ID, customer, vehicle..."
              className="w-full min-h-[40px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-slate-300 text-sm focus:outline-none focus:border-blue-700"
            />
          </div>
        </div>

        {/* Request List */}
        {visibleRequests.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-600">
            No PDI requests in this queue right now.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleRequests.map((req) => {
              const selectedInspectorId =
                selectedInspectorMap[req.pdiId] ||
                req.assignedInspectorId ||
                activeInspectors[0]?.id ||
                '';

              return (
                <article
                  key={req.pdiId}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-600">
                        <span className="font-bold text-slate-900">
                          {req.pdiId}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span>{req.customer.customerId}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-semibold text-blue-700">
                          {req.powertrain}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-sans inline-flex items-center gap-1 text-slate-500">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {req.scheduledSlot}
                        </span>
                      </div>

                      <h2 className="text-lg font-bold text-slate-900">
                        {req.make} {req.model} {req.variant} ({req.color})
                      </h2>

                      <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span className="font-medium text-slate-900">
                          {req.customer.name}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Phone className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {req.customer.phone}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {req.customer.email}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {req.dealershipLocation}
                        </span>
                      </div>

                      {req.priorityNote && (
                        <p className="text-xs text-slate-600 pt-1">
                          Note: {req.priorityNote}
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-semibold text-slate-800">
                        {req.status}
                      </span>
                      {req.assignedInspectorName && (
                        <div className="text-xs text-slate-500 mt-0.5">
                          Inspector: {req.assignedInspectorName}
                        </div>
                      )}
                      {typeof req.healthScore === 'number' && (
                        <div className="text-sm font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
                          Score {req.healthScore}/100
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Bar by Stage */}
                  {req.status === 'Requested' && (
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-slate-500">
                        Accept this customer booking to unlock inspector allotment.
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingPdiId(req.pdiId);
                            setRejectReason('');
                          }}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
                          <span>Decline</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onAcceptRequest(req.pdiId);
                            setNotice(
                              `Accepted ${req.pdiId}. Select an inspector in "Ready to Allot" to dispatch.`
                            );
                            setActiveTab('accepted');
                          }}
                          className="min-h-[38px] px-4 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Accept Request</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {rejectingPdiId === req.pdiId && (
                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Optional reason for declining this slot..."
                        className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleConfirmReject(req.pdiId)}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Confirm Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectingPdiId(null)}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-600 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {(req.status === 'Accepted' || req.status === 'Assigned') && (
                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex-1 max-w-md">
                        <label
                          htmlFor={`assign-${req.pdiId}`}
                          className="block text-[11px] font-medium text-slate-500 mb-1"
                        >
                          {req.status === 'Accepted'
                            ? 'Select Inspector / Technician to Allot'
                            : 'Reassign Inspector / Technician'}
                        </label>
                        <select
                          id={`assign-${req.pdiId}`}
                          value={selectedInspectorId}
                          onChange={(e) =>
                            setSelectedInspectorMap((prev) => ({
                              ...prev,
                              [req.pdiId]: e.target.value,
                            }))
                          }
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800"
                        >
                          {activeInspectors.map((insp) => (
                            <option key={insp.id} value={insp.id}>
                              {insp.fullName} ·{' '}
                              {insp.employeeCode ?? ROLE_LABELS[insp.role]} ·{' '}
                              {insp.department ?? insp.bayZone ?? 'Field'} (
                              {workloadByInspector[insp.id] ?? 0} active)
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="button"
                        disabled={activeInspectors.length === 0}
                        onClick={() => handleAllot(req)}
                        className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 self-end cursor-pointer"
                      >
                        <UserCheck className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {req.status === 'Accepted'
                            ? 'Allot to Inspector'
                            : 'Update Allotment'}
                        </span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
