import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Car,
  Clock,
  Fuel,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Settings2,
  User,
  X,
  Zap,
} from 'lucide-react';
import {
  PdiRequestRecord,
  PdiRequestStatus,
  PowertrainType,
  TechnicianSession,
} from '../types/pdi';
import {
  generateUniqueCustomerId,
  generateUniquePdiId,
} from '../data/pdiRequestsData';

interface AllottedPdiListPageProps {
  technician: TechnicianSession;
  requests: PdiRequestRecord[];
  onStartRequest: (request: PdiRequestRecord) => void;
  onCreateRequest: (request: PdiRequestRecord) => void;
  onSignOut: () => void;
}

export function AllottedPdiListPage({
  technician,
  requests,
  onStartRequest,
  onCreateRequest,
  onSignOut,
}: AllottedPdiListPageProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | PdiRequestStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  // Walk-in / New PDI Allotment Form state
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerEmail, setNewCustomerEmail] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newMake, setNewMake] = useState('');
  const [newModel, setNewModel] = useState('');
  const [newVariant, setNewVariant] = useState('');
  const [newColor, setNewColor] = useState('');
  const [newVin, setNewVin] = useState('');
  const [newPowertrain, setNewPowertrain] = useState<PowertrainType>('EV');
  const [formError, setFormError] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      all: requests.length,
      assigned: requests.filter((r) => r.status === 'Assigned').length,
      inProgress: requests.filter((r) => r.status === 'In Progress').length,
      completed: requests.filter((r) => r.status === 'Completed').length,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((req) => {
      if (statusFilter !== 'All' && req.status !== statusFilter) return false;
      if (!q) return true;
      return (
        req.pdiId.toLowerCase().includes(q) ||
        req.customer.customerId.toLowerCase().includes(q) ||
        req.customer.name.toLowerCase().includes(q) ||
        req.customer.email.toLowerCase().includes(q) ||
        req.customer.phone.toLowerCase().includes(q) ||
        `${req.make} ${req.model} ${req.variant}`.toLowerCase().includes(q) ||
        req.vinNumber.toLowerCase().includes(q)
      );
    });
  }, [requests, statusFilter, searchQuery]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const email = newCustomerEmail.trim();
    if (
      !newCustomerName.trim() ||
      !email.includes('@') ||
      !newCustomerPhone.trim() ||
      !newLocation.trim() ||
      !newMake.trim() ||
      !newModel.trim()
    ) {
      setFormError(
        'Enter Customer Name, valid Email ID, Phone Number, Location, Vehicle Make, and Model.'
      );
      return;
    }

    const created: PdiRequestRecord = {
      pdiId: generateUniquePdiId(),
      customer: {
        customerId: generateUniqueCustomerId(),
        name: newCustomerName.trim(),
        email,
        phone: newCustomerPhone.trim(),
      },
      scheduledSlot: `Today · ${new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}`,
      dealershipLocation: newLocation.trim(),
      make: newMake.trim(),
      model: newModel.trim(),
      variant: newVariant.trim() || 'Standard',
      color: newColor.trim() || 'Metallic',
      odometerKm: '10',
      vinNumber: newVin.trim().toUpperCase(),
      powertrain: newPowertrain,
      status: 'Assigned',
    };

    onCreateRequest(created);
    setCreateOpen(false);
    setFormError(null);
    setNewCustomerName('');
    setNewCustomerEmail('');
    setNewCustomerPhone('');
    setNewLocation('');
    setNewMake('');
    setNewModel('');
    setNewVariant('');
    setNewColor('');
    setNewVin('');
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
      {/* Top Bar — 3-Zone Contract */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            BayCheck PDI
          </span>

          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 truncate">
            <span className="font-semibold text-slate-900">{technician.name}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">
              {technician.role ?? 'Inspector'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{technician.technicianId}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{technician.email}</span>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Page Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span className="capitalize">
                {technician.role ?? 'Technician'} Queue
              </span>
              <span aria-hidden="true">·</span>
              <span>{technician.bayZone}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {counts.assigned} assigned · {counts.inProgress} in progress ·{' '}
                {counts.completed} completed
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
              Allotted PDI Requests
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Select an allotted request below to begin or resume its Pre-Delivery Inspection.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>New PDI Request</span>
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start">
            {(['All', 'Assigned', 'In Progress', 'Completed'] as const).map(
              (tab) => {
                const active = statusFilter === tab;
                const count =
                  tab === 'All'
                    ? counts.all
                    : tab === 'Assigned'
                      ? counts.assigned
                      : tab === 'In Progress'
                        ? counts.inProgress
                        : counts.completed;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab} ({count})
                  </button>
                );
              }
            )}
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
              placeholder="Search PDI ID, Customer ID, name, VIN..."
              className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        </div>

        {/* Allotted PDI Request Cards */}
        {filteredRequests.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              No allotted PDI requests match your current filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredRequests.map((req) => {
              const PowertrainIcon =
                req.powertrain === 'EV'
                  ? Zap
                  : req.powertrain === 'AMT'
                    ? Settings2
                    : Fuel;

              const statusColor =
                req.status === 'Completed'
                  ? 'text-emerald-700'
                  : req.status === 'In Progress'
                    ? 'text-amber-700'
                    : 'text-blue-700';

              return (
                <article
                  key={req.pdiId}
                  onClick={() => onStartRequest(req)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onStartRequest(req);
                    }
                  }}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-md p-5 transition-all cursor-pointer flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <div className="space-y-3">
                    {/* Top Metadata Line (Zero-Pill discipline) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-slate-600">
                        <span className="font-bold text-slate-900">{req.pdiId}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span>{req.customer.customerId}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                          <PowertrainIcon className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                          {req.powertrain}
                        </span>
                      </div>
                      <span className={`font-semibold ${statusColor}`}>
                        {req.status}
                      </span>
                    </div>

                    {/* Vehicle Title */}
                    <div>
                      <h2 className="text-lg font-bold tracking-tight text-slate-900 flex items-center gap-2">
                        <Car className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                        <span>
                          {req.make} {req.model} {req.variant}
                        </span>
                      </h2>
                      <div className="mt-1 text-xs text-slate-500 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span>{req.color}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">
                          VIN {req.vinNumber || 'Pending'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {req.scheduledSlot}
                        </span>
                      </div>
                    </div>

                    {/* Linked Customer Identity Block */}
                    <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                      <div className="inline-flex items-center gap-1.5 truncate">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span className="font-medium text-slate-900 truncate">
                          {req.customer.name}
                        </span>
                      </div>
                      <div className="inline-flex items-center gap-1.5 font-mono tabular-nums truncate">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span className="truncate">{req.customer.phone}</span>
                      </div>
                      <div className="inline-flex items-center gap-1.5 sm:col-span-2 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span className="truncate">{req.customer.email}</span>
                      </div>
                      <div className="inline-flex items-center gap-1.5 sm:col-span-2 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span className="truncate">{req.dealershipLocation}</span>
                      </div>
                    </div>

                    {req.priorityNote && (
                      <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
                        {req.priorityNote}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      {req.powertrain === 'EV'
                        ? 'EV High-Voltage + Common Chassis Checklist'
                        : `${req.powertrain} Engine/Gearbox + Common Chassis Checklist`}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-700 whitespace-nowrap shrink-0">
                      <span>
                        {req.status === 'In Progress'
                          ? 'Resume PDI'
                          : req.status === 'Completed'
                            ? 'Open Report'
                            : 'Begin PDI'}
                      </span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* New Walk-In PDI Allotment Modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create new PDI request"
          onClick={() => setCreateOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Register New Allotted PDI Request
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Auto-assigns a unique PDI ID and links a unique Customer ID to email, name, and phone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close dialog"
                className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Customer Full Name *
                  </label>
                  <input
                    type="text"
                    value={newCustomerName}
                    onChange={(e) => setNewCustomerName(e.target.value)}
                    placeholder="e.g. Siddharth Rao"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Customer Phone *
                  </label>
                  <input
                    type="tel"
                    value={newCustomerPhone}
                    onChange={(e) => setNewCustomerPhone(e.target.value)}
                    placeholder="+91 98450 11223"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Customer Email ID *
                  </label>
                  <input
                    type="email"
                    value={newCustomerEmail}
                    onChange={(e) => setNewCustomerEmail(e.target.value)}
                    placeholder="customer@example.com"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Dealership / Stockyard Location *
                  </label>
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="e.g. Trident Motors Stockyard — Bengaluru"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Make *
                  </label>
                  <input
                    type="text"
                    value={newMake}
                    onChange={(e) => setNewMake(e.target.value)}
                    placeholder="e.g. Tata, Hyundai, Kia"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Model *
                  </label>
                  <input
                    type="text"
                    value={newModel}
                    onChange={(e) => setNewModel(e.target.value)}
                    placeholder="e.g. Curvv.ev, Creta"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Variant
                  </label>
                  <input
                    type="text"
                    value={newVariant}
                    onChange={(e) => setNewVariant(e.target.value)}
                    placeholder="e.g. Empowered+ 55"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Color
                  </label>
                  <input
                    type="text"
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                    placeholder="e.g. Pristine White"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    VIN / Chassis Number (Optional at booking)
                  </label>
                  <input
                    type="text"
                    value={newVin}
                    onChange={(e) =>
                      setNewVin(e.target.value.toUpperCase().replace(/\s+/g, ''))
                    }
                    placeholder="17-character VIN"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono uppercase"
                  />
                </div>
                <div className="sm:col-span-2">
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">
                    Powertrain Type *
                  </span>
                  <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
                    {(['ICE', 'AMT', 'EV'] as PowertrainType[]).map((pt) => (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => setNewPowertrain(pt)}
                        className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          newPowertrain === pt
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {pt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {formError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
                  {formError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Create &amp; Begin PDI
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
