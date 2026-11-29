import { useMemo, useState } from 'react';
import {
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  FileText,
  Fuel,
  LogOut,
  MapPin,
  Plus,
  Settings2,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import {
  CustomerVehicleRecord,
  PdiRequestRecord,
  PowertrainType,
  UserProfileRecord,
} from '../types/pdi';
import {
  generateUniqueCustomerId,
  generateUniquePdiId,
} from '../data/pdiRequestsData';

interface CustomerDashboardPageProps {
  currentUser: UserProfileRecord;
  vehicles: CustomerVehicleRecord[];
  requests: PdiRequestRecord[];
  onAddVehicle: (vehicle: CustomerVehicleRecord) => void;
  onCreatePdiRequest: (request: PdiRequestRecord) => void;
  onOpenCompletedReport?: (request: PdiRequestRecord) => void;
  onSignOut: () => void;
}

type CustomerTab = 'overview' | 'vehicles' | 'reports';

export function CustomerDashboardPage({
  currentUser,
  vehicles,
  requests,
  onAddVehicle,
  onCreatePdiRequest,
  onOpenCompletedReport,
  onSignOut,
}: CustomerDashboardPageProps) {
  const [activeTab, setActiveTab] = useState<CustomerTab>('overview');
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [requestPdiOpen, setRequestPdiOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<PdiRequestRecord | null>(
    null
  );
  const [banner, setBanner] = useState<string | null>(null);

  // Add Vehicle form
  const [vMake, setVMake] = useState('');
  const [vModel, setVModel] = useState('');
  const [vVariant, setVVariant] = useState('');
  const [vColor, setVColor] = useState('');
  const [vVin, setVVin] = useState('');
  const [vRegNo, setVRegNo] = useState('');
  const [vOdometer, setVOdometer] = useState('10');
  const [vPowertrain, setVPowertrain] = useState<PowertrainType>('EV');
  const [vLocation, setVLocation] = useState('');
  const [vehicleError, setVehicleError] = useState<string | null>(null);

  // Request PDI form
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [reqLocation, setReqLocation] = useState('');
  const [reqSlot, setReqSlot] = useState('Tomorrow · 10:30 AM');
  const [reqNotes, setReqNotes] = useState('');
  const [reqError, setReqError] = useState<string | null>(null);

  const myVehicles = useMemo(
    () =>
      vehicles.filter(
        (v) =>
          v.ownerUserId === currentUser.id ||
          (currentUser.customerCode && v.customerCode === currentUser.customerCode)
      ),
    [vehicles, currentUser]
  );

  const myRequests = useMemo(
    () =>
      requests.filter(
        (r) =>
          r.customer.userId === currentUser.id ||
          r.customer.email.toLowerCase() === currentUser.email.toLowerCase() ||
          (currentUser.customerCode &&
            r.customer.customerId === currentUser.customerCode)
      ),
    [requests, currentUser]
  );

  const activeRequests = useMemo(
    () => myRequests.filter((r) => r.status !== 'Completed'),
    [myRequests]
  );

  const completedReports = useMemo(
    () => myRequests.filter((r) => r.status === 'Completed'),
    [myRequests]
  );

  const openRequestModalForVehicle = (vehicle?: CustomerVehicleRecord) => {
    setReqError(null);
    if (vehicle) {
      setSelectedVehicleId(vehicle.id);
      setReqLocation(vehicle.dealershipLocation);
    } else if (myVehicles.length > 0) {
      setSelectedVehicleId(myVehicles[0].id);
      setReqLocation(myVehicles[0].dealershipLocation);
    } else {
      setSelectedVehicleId('');
      setReqLocation('');
    }
    setReqSlot('Tomorrow · 10:30 AM');
    setReqNotes('');
    setRequestPdiOpen(true);
  };

  const handleAddVehicleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vMake.trim() || !vModel.trim() || !vLocation.trim()) {
      setVehicleError(
        'Enter Vehicle Make, Model, and Dealership / Delivery Location.'
      );
      return;
    }

    const created: CustomerVehicleRecord = {
      id: `veh-${Date.now()}`,
      ownerUserId: currentUser.id,
      customerCode: currentUser.customerCode ?? generateUniqueCustomerId(),
      make: vMake.trim(),
      model: vModel.trim(),
      variant: vVariant.trim() || 'Standard',
      color: vColor.trim() || 'Metallic',
      vinNumber: vVin.trim().toUpperCase(),
      registrationNo: vRegNo.trim().toUpperCase() || 'New Delivery (Unregistered)',
      odometerKm: vOdometer.trim() || '10',
      powertrain: vPowertrain,
      dealershipLocation: vLocation.trim(),
      createdAt: new Date().toISOString(),
    };

    onAddVehicle(created);
    setAddVehicleOpen(false);
    setVehicleError(null);
    setVMake('');
    setVModel('');
    setVVariant('');
    setVColor('');
    setVVin('');
    setVRegNo('');
    setVOdometer('10');
    setVLocation('');
    setBanner(
      `${created.make} ${created.model} added to your garage. You can now request a PDI.`
    );
  };

  const handleRequestPdiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenVehicle = myVehicles.find((v) => v.id === selectedVehicleId);
    if (!chosenVehicle) {
      setReqError('Select a vehicle first (or add a vehicle to your garage).');
      return;
    }
    if (!reqLocation.trim() || !reqSlot.trim()) {
      setReqError('Provide the dealership stockyard location and preferred slot.');
      return;
    }

    const newPdi: PdiRequestRecord = {
      pdiId: generateUniquePdiId(),
      customer: {
        customerId: currentUser.customerCode ?? generateUniqueCustomerId(),
        userId: currentUser.id,
        name: currentUser.fullName,
        email: currentUser.email,
        phone: currentUser.phone || '+91 00000 00000',
      },
      vehicleId: chosenVehicle.id,
      dealershipLocation: reqLocation.trim(),
      make: chosenVehicle.make,
      model: chosenVehicle.model,
      variant: chosenVehicle.variant,
      color: chosenVehicle.color,
      vinNumber: chosenVehicle.vinNumber,
      odometerKm: chosenVehicle.odometerKm,
      powertrain: chosenVehicle.powertrain,
      scheduledSlot: reqSlot.trim(),
      status: 'Requested',
      priorityNote: reqNotes.trim() || undefined,
    };

    onCreatePdiRequest(newPdi);
    setRequestPdiOpen(false);
    setReqError(null);
    setBanner(
      `PDI Request ${newPdi.pdiId} submitted for ${newPdi.make} ${newPdi.model}. Awaiting Dispatch Manager acceptance.`
    );
  };

  const renderStatusText = (req: PdiRequestRecord) => {
    switch (req.status) {
      case 'Requested':
        return { text: 'Requested · Pending Manager Approval', tone: 'text-amber-700' };
      case 'Accepted':
        return { text: 'Accepted · Awaiting Inspector Allotment', tone: 'text-blue-700' };
      case 'Assigned':
        return {
          text: `Allotted to ${req.assignedInspectorName ?? 'Inspector'}`,
          tone: 'text-blue-700',
        };
      case 'In Progress':
        return {
          text: `Inspection Live (${req.assignedInspectorName ?? 'Inspector'})`,
          tone: 'text-amber-700',
        };
      case 'Completed':
        return { text: 'Completed · Report Ready', tone: 'text-emerald-700' };
      case 'Rejected':
        return { text: 'Declined by Dispatch', tone: 'text-red-700' };
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
      {/* Clean Single-Line Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              BayCheck PDI
            </span>

            <nav
              aria-label="Customer portal navigation"
              className="hidden md:flex items-center gap-1"
            >
              {(
                [
                  { id: 'overview', label: 'Dashboard' },
                  { id: 'vehicles', label: `My Vehicles (${myVehicles.length})` },
                  { id: 'reports', label: `PDI Reports (${completedReports.length})` },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeTab === item.id
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-900">
                {currentUser.fullName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {currentUser.customerCode ?? 'CUSTOMER'}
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
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Mobile Nav Switcher */}
        <div className="flex md:hidden items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          {(
            [
              { id: 'overview', label: 'Dashboard' },
              { id: 'vehicles', label: `Vehicles (${myVehicles.length})` },
              { id: 'reports', label: `Reports (${completedReports.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex-1 min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer ${
                activeTab === item.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {banner && (
          <div
            role="status"
            className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs sm:text-sm text-blue-900 flex items-center justify-between gap-3"
          >
            <span>{banner}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Header + Actions */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span>Customer Portal</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-700">
                {currentUser.customerCode ?? 'CUST'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentUser.email}</span>
              {currentUser.phone && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {currentUser.phone}
                  </span>
                </>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
              Welcome, {currentUser.fullName.split(' ')[0]}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setVehicleError(null);
                setAddVehicleOpen(true);
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Add Vehicle</span>
            </button>
            <button
              type="button"
              onClick={() => openRequestModalForVehicle()}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.98]"
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Request a PDI</span>
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="text-xs font-medium text-slate-500">My Vehicles</div>
            <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-slate-900">
              {myVehicles.length}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Registered for Pre-Delivery Inspection
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="text-xs font-medium text-slate-500">
              Active PDI Requests
            </div>
            <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-blue-700">
              {activeRequests.length}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Awaiting approval, allotment, or field audit
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="text-xs font-medium text-slate-500">
              Completed PDI Reports
            </div>
            <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-emerald-700">
              {completedReports.length}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Certified health scores &amp; delivery verdicts
            </div>
          </div>
        </section>

        {/* TAB: OVERVIEW & ACTIVE REQUESTS */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Active Requests */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Active PDI Requests
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {activeRequests.length} open
                </span>
              </div>

              {activeRequests.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-700">
                    No active PDI requests right now.
                  </p>
                  <p className="text-xs text-slate-500">
                    Add your vehicle and submit a PDI booking to schedule a certified inspector.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {activeRequests.map((req) => {
                    const st = renderStatusText(req);
                    return (
                      <article
                        key={req.pdiId}
                        className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="font-mono tabular-nums text-slate-600 flex items-center gap-2">
                            <span className="font-bold text-slate-900">
                              {req.pdiId}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="font-semibold text-blue-700">
                              {req.powertrain}
                            </span>
                          </div>
                          <span className={`font-semibold ${st.tone}`}>
                            {st.text}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-base font-bold text-slate-900">
                            {req.make} {req.model} {req.variant}
                          </h3>
                          <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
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

                        <div className="text-xs text-slate-600 inline-flex items-center gap-1.5">
                          <MapPin
                            className="w-3.5 h-3.5 text-slate-400 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{req.dealershipLocation}</span>
                        </div>

                        {/* Lifecycle Stepper */}
                        <div className="pt-3 border-t border-slate-100 grid grid-cols-4 gap-2 text-[11px]">
                          {(
                            [
                              { key: 'Requested', label: '1. Requested' },
                              { key: 'Accepted', label: '2. Accepted' },
                              { key: 'Assigned', label: '3. Allotted' },
                              { key: 'In Progress', label: '4. Inspecting' },
                            ] as const
                          ).map((step, idx) => {
                            const orderMap: Record<string, number> = {
                              Requested: 0,
                              Accepted: 1,
                              Assigned: 2,
                              'In Progress': 3,
                              Completed: 4,
                              Rejected: -1,
                            };
                            const reached = (orderMap[req.status] ?? 0) >= idx;
                            return (
                              <div
                                key={step.key}
                                className={`pt-1.5 border-t-2 font-medium ${
                                  reached
                                    ? 'border-blue-700 text-slate-900'
                                    : 'border-slate-200 text-slate-400'
                                }`}
                              >
                                {step.label}
                              </div>
                            );
                          })}
                        </div>

                        {req.rejectionReason && (
                          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                            Reason: {req.rejectionReason}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Earlier Completed PDI Reports Preview */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Completed PDI Reports
                </h2>
                {completedReports.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('reports')}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    View all reports
                  </button>
                )}
              </div>

              {completedReports.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                  <p className="text-sm text-slate-600">
                    Your completed vehicle inspection reports will appear here as soon as an inspector finalizes your PDI.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {completedReports.map((rep) => (
                    <article
                      key={rep.pdiId}
                      className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-bold text-slate-900">
                            {rep.pdiId}
                          </span>
                          <span className="font-semibold text-emerald-700 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            {rep.verdictLabel ?? 'Inspection Completed'}
                          </span>
                        </div>

                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3 className="text-base font-bold text-slate-900">
                              {rep.make} {rep.model} {rep.variant}
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Inspector: {rep.assignedInspectorName ?? 'Certified Inspector'} ·{' '}
                              {rep.completedAt ?? rep.scheduledSlot}
                            </p>
                          </div>
                          {typeof rep.healthScore === 'number' && (
                            <div className="text-right shrink-0">
                              <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
                                {rep.healthScore}
                                <span className="text-xs font-normal text-slate-400">
                                  /100
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Health Score
                              </div>
                            </div>
                          )}
                        </div>

                        {rep.reportHighlights && rep.reportHighlights.length > 0 && (
                          <ul className="pt-2 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                            {rep.reportHighlights.slice(0, 3).map((line, idx) => (
                              <li key={idx}>• {line}</li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedReport(rep)}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>View PDI Report</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB: MY VEHICLES */}
        {activeTab === 'vehicles' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                My Registered Vehicles
              </h2>
              <button
                type="button"
                onClick={() => setAddVehicleOpen(true)}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Another Vehicle</span>
              </button>
            </div>

            {myVehicles.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                <p className="text-sm font-medium text-slate-700">
                  No vehicles added yet.
                </p>
                <button
                  type="button"
                  onClick={() => setAddVehicleOpen(true)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Add Your First Vehicle
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myVehicles.map((veh) => {
                  const PtIcon =
                    veh.powertrain === 'EV'
                      ? Zap
                      : veh.powertrain === 'AMT'
                        ? Settings2
                        : Fuel;
                  return (
                    <article
                      key={veh.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                            <PtIcon className="w-3.5 h-3.5" aria-hidden="true" />
                            {veh.powertrain}
                          </span>
                          <span className="font-mono">
                            {veh.registrationNo}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                          <Car className="w-4 h-4 text-slate-400" aria-hidden="true" />
                          <span>
                            {veh.make} {veh.model} {veh.variant}
                          </span>
                        </h3>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                          <span>{veh.color}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">
                            VIN {veh.vinNumber || 'Pending'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {veh.odometerKm} km
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 inline-flex items-center gap-1.5 pt-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          <span>{veh.dealershipLocation}</span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => openRequestModalForVehicle(veh)}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          Request PDI for this Vehicle
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB: REPORTS */}
        {activeTab === 'reports' && (
          <section className="space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              All Completed PDI Reports
            </h2>
            {completedReports.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-600">
                You have no completed PDI reports yet.
              </div>
            ) : (
              <div className="space-y-3">
                {completedReports.map((rep) => (
                  <article
                    key={rep.pdiId}
                    className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-mono text-slate-500 flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {rep.pdiId}
                        </span>
                        <span>·</span>
                        <span>{rep.powertrain}</span>
                        <span>·</span>
                        <span>{rep.completedAt ?? rep.scheduledSlot}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">
                        {rep.make} {rep.model} {rep.variant} ({rep.color})
                      </h3>
                      <p className="text-xs text-slate-600">
                        {rep.dealershipLocation} · Inspected by{' '}
                        {rep.assignedInspectorName ?? 'Certified Inspector'}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      {typeof rep.healthScore === 'number' && (
                        <div className="text-right">
                          <div className="text-xl font-bold font-mono tabular-nums text-emerald-700">
                            {rep.healthScore}/100
                          </div>
                          <div className="text-[11px] font-medium text-emerald-700">
                            {rep.verdictLabel}
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedReport(rep)}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        Open Report
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* ADD VEHICLE MODAL */}
      {addVehicleOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add vehicle"
          onClick={() => setAddVehicleOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Add Vehicle to Garage
                </h2>
                <p className="text-xs text-slate-500">
                  Saved to your customer profile ({currentUser.customerCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddVehicleOpen(false)}
                className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleAddVehicleSubmit} className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Make *
                  </label>
                  <input
                    type="text"
                    value={vMake}
                    onChange={(e) => setVMake(e.target.value)}
                    placeholder="e.g. Tata, Hyundai, BYD"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Model *
                  </label>
                  <input
                    type="text"
                    value={vModel}
                    onChange={(e) => setVModel(e.target.value)}
                    placeholder="e.g. Curvv.ev, Creta"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Variant
                  </label>
                  <input
                    type="text"
                    value={vVariant}
                    onChange={(e) => setVVariant(e.target.value)}
                    placeholder="e.g. Empowered+ 55"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Color
                  </label>
                  <input
                    type="text"
                    value={vColor}
                    onChange={(e) => setVColor(e.target.value)}
                    placeholder="e.g. Pearl White"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    VIN / Chassis No.
                  </label>
                  <input
                    type="text"
                    value={vVin}
                    onChange={(e) =>
                      setVVin(e.target.value.toUpperCase().replace(/\s+/g, ''))
                    }
                    placeholder="17-char VIN"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Odometer (km)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={vOdometer}
                    onChange={(e) => setVOdometer(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Registration Number (Optional for brand-new delivery)
                  </label>
                  <input
                    type="text"
                    value={vRegNo}
                    onChange={(e) => setVRegNo(e.target.value.toUpperCase())}
                    placeholder="Leave blank if unregistered delivery"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <span className="block text-xs font-medium text-slate-700 mb-1">
                    Powertrain Type *
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                    {(['EV', 'ICE', 'AMT'] as PowertrainType[]).map((pt) => (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => setVPowertrain(pt)}
                        className={`min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${
                          vPowertrain === pt
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        {pt}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Dealership / Stockyard Location *
                  </label>
                  <input
                    type="text"
                    value={vLocation}
                    onChange={(e) => setVLocation(e.target.value)}
                    placeholder="e.g. Trident Hyundai Stockyard — Bengaluru"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {vehicleError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
                  {vehicleError}
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddVehicleOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Save Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REQUEST PDI MODAL */}
      {requestPdiOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Request PDI"
          onClick={() => setRequestPdiOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Request a Pre-Delivery Inspection
                </h2>
                <p className="text-xs text-slate-500">
                  Generates a unique PDI ID and routes to a Dispatch Manager for allotment.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequestPdiOpen(false)}
                className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleRequestPdiSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Select Vehicle *
                </label>
                {myVehicles.length === 0 ? (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2">
                    <span>Add a vehicle first before booking a PDI.</span>
                    <button
                      type="button"
                      onClick={() => {
                        setRequestPdiOpen(false);
                        setAddVehicleOpen(true);
                      }}
                      className="font-semibold underline cursor-pointer"
                    >
                      Add Vehicle
                    </button>
                  </div>
                ) : (
                  <select
                    value={selectedVehicleId}
                    onChange={(e) => {
                      setSelectedVehicleId(e.target.value);
                      const found = myVehicles.find(
                        (v) => v.id === e.target.value
                      );
                      if (found) setReqLocation(found.dealershipLocation);
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    {myVehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.make} {v.model} {v.variant} ({v.powertrain}) ·{' '}
                        {v.color}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Dealership / Yard Location *
                </label>
                <input
                  type="text"
                  value={reqLocation}
                  onChange={(e) => setReqLocation(e.target.value)}
                  placeholder="Enter showroom or stockyard address"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Preferred Date &amp; Time Slot *
                </label>
                <input
                  type="text"
                  value={reqSlot}
                  onChange={(e) => setReqSlot(e.target.value)}
                  placeholder="e.g. Tomorrow · 10:30 AM"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Special Focus Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={reqNotes}
                  onChange={(e) => setReqNotes(e.target.value)}
                  placeholder="e.g. Please check front bumper shade & EV charging flap alignment."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              {reqError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
                  {reqError}
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRequestPdiOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={myVehicles.length === 0}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  Submit PDI Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COMPLETED REPORT VIEWER MODAL */}
      {selectedReport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Completed PDI report"
          onClick={() => setSelectedReport(null)}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-xs font-mono text-slate-500">
                  {selectedReport.pdiId} · {selectedReport.customer.customerId}
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  {selectedReport.make} {selectedReport.model}{' '}
                  {selectedReport.variant}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">Executive Verdict</div>
                  <div className="text-base font-bold text-emerald-700 inline-flex items-center gap-1.5 mt-0.5">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    {selectedReport.verdictLabel ?? 'Inspection Complete'}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Inspector: {selectedReport.assignedInspectorName ?? 'BayCheck Inspector'} (
                    {selectedReport.assignedInspectorCode ?? 'CERTIFIED'})
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold font-mono tabular-nums text-emerald-700">
                    {selectedReport.healthScore ?? 92}
                    <span className="text-xs font-normal text-slate-400">
                      /100
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">Health Score</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-500">VIN / Chassis</div>
                  <div className="font-mono font-semibold text-slate-900">
                    {selectedReport.vinNumber || 'Verified on site'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Powertrain</div>
                  <div className="font-semibold text-slate-900">
                    {selectedReport.powertrain}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Dealership</div>
                  <div className="font-medium text-slate-900">
                    {selectedReport.dealershipLocation}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Completed At</div>
                  <div className="font-medium text-slate-900">
                    {selectedReport.completedAt ?? selectedReport.scheduledSlot}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-2">
                <div className="text-xs font-bold text-slate-900">
                  Key Inspection Findings
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {(
                    selectedReport.reportHighlights ?? [
                      'Full 22-panel visual & paint micron inspection recorded.',
                      'Outer electricals, cabin controls & OBD2 diagnostics completed.',
                    ]
                  ).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                {onOpenCompletedReport && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedReport;
                      setSelectedReport(null);
                      onOpenCompletedReport(target);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Open Full Executive Dossier
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
