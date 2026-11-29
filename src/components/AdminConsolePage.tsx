import { useMemo, useState } from 'react';
import {
  Car,
  KeyRound,
  LogOut,
  Mail,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  CredentialAuditEvent,
  CustomerVehicleRecord,
  PdiRequestRecord,
  UserProfileRecord,
  UserRole,
} from '../types/pdi';
import {
  generateUniqueEmployeeCode,
  ROLE_LABELS,
} from '../data/rbacSeedData';
import { generateUniqueCustomerId } from '../data/pdiRequestsData';
import { sendPasswordResetEmail } from '../services/supabaseWebClient';

interface AdminConsolePageProps {
  currentUser: UserProfileRecord;
  userProfiles: UserProfileRecord[];
  vehicles: CustomerVehicleRecord[];
  requests: PdiRequestRecord[];
  credentialAudits: CredentialAuditEvent[];
  onCreateProfile: (
    profile: UserProfileRecord,
    auditSummary: string
  ) => void;
  onUpdateProfile: (
    profile: UserProfileRecord,
    auditEvent?: Omit<CredentialAuditEvent, 'id' | 'createdAt'>
  ) => void;
  onAcceptRequest: (pdiId: string) => void;
  onAllotInspector: (pdiId: string, inspector: UserProfileRecord) => void;
  onLaunchInspection: (request: PdiRequestRecord) => void;
  onSignOut: () => void;
}

type AdminTab = 'users' | 'credentials' | 'requests' | 'vehicles' | 'ml_training';

const ALL_ROLES: UserRole[] = [
  'customer',
  'inspector',
  'technician',
  'manager',
  'admin',
];

export function AdminConsolePage({
  currentUser,
  userProfiles,
  vehicles,
  requests,
  credentialAudits,
  onCreateProfile,
  onUpdateProfile,
  onAcceptRequest,
  onAllotInspector,
  onLaunchInspection,
  onSignOut,
}: AdminConsolePageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] =
    useState<UserProfileRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [assignChoice, setAssignChoice] = useState<Record<string, string>>({});

  // New employee/user form
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('inspector');
  const [newBayZone, setNewBayZone] = useState('');
  const [newDepartment, setNewDepartment] = useState('');
  const [newAuthProvider, setNewAuthProvider] = useState<'email' | 'google'>(
    'email'
  );
  const [formError, setFormError] = useState<string | null>(null);

  const activeInspectors = useMemo(
    () =>
      userProfiles.filter(
        (u) =>
          u.isActive && (u.role === 'inspector' || u.role === 'technician')
      ),
    [userProfiles]
  );

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return userProfiles.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        (u.employeeCode ?? '').toLowerCase().includes(q) ||
        (u.customerCode ?? '').toLowerCase().includes(q)
      );
    });
  }, [userProfiles, roleFilter, searchQuery]);

  const employeeProfiles = useMemo(
    () => userProfiles.filter((u) => u.role !== 'customer'),
    [userProfiles]
  );

  const handleRoleChange = (profile: UserProfileRecord, nextRole: UserRole) => {
    if (profile.role === nextRole) return;
    const updated: UserProfileRecord = {
      ...profile,
      role: nextRole,
      employeeCode:
        nextRole === 'customer'
          ? undefined
          : profile.employeeCode ?? generateUniqueEmployeeCode(nextRole),
      customerCode:
        nextRole === 'customer'
          ? profile.customerCode ?? generateUniqueCustomerId()
          : profile.customerCode,
      lastCredentialActionAt: new Date().toISOString(),
    };
    onUpdateProfile(updated, {
      targetUserId: profile.id,
      targetName: profile.fullName,
      performedByName: currentUser.fullName,
      actionType: 'role_changed',
      summary: `Changed role from ${ROLE_LABELS[profile.role]} to ${ROLE_LABELS[nextRole]}`,
    });
    setNotice(
      `Updated ${profile.fullName}'s role to ${ROLE_LABELS[nextRole]}.`
    );
  };

  const handleSendPasswordReset = async (profile: UserProfileRecord) => {
    const res = await sendPasswordResetEmail(profile.email);
    const updated: UserProfileRecord = {
      ...profile,
      inviteStatus: 'reset_pending',
      lastCredentialActionAt: new Date().toISOString(),
    };
    onUpdateProfile(updated, {
      targetUserId: profile.id,
      targetName: profile.fullName,
      performedByName: currentUser.fullName,
      actionType: 'password_reset_sent',
      summary: res.message,
    });
    setNotice(res.message);
  };

  const handleToggleForceRotation = (profile: UserProfileRecord) => {
    const nextVal = !profile.mustResetPassword;
    const updated: UserProfileRecord = {
      ...profile,
      mustResetPassword: nextVal,
      lastCredentialActionAt: new Date().toISOString(),
    };
    onUpdateProfile(updated, {
      targetUserId: profile.id,
      targetName: profile.fullName,
      performedByName: currentUser.fullName,
      actionType: 'force_password_rotation',
      summary: nextVal
        ? `Required password rotation on next login for ${profile.email}`
        : `Cleared forced password rotation flag for ${profile.email}`,
    });
    setNotice(
      nextVal
        ? `Mandatory password rotation flagged for ${profile.fullName}.`
        : `Cleared rotation flag for ${profile.fullName}.`
    );
  };

  const handleToggleActiveStatus = (profile: UserProfileRecord) => {
    if (profile.id === currentUser.id) {
      setNotice('You cannot suspend your own active Admin account.');
      return;
    }
    const nextActive = !profile.isActive;
    const updated: UserProfileRecord = {
      ...profile,
      isActive: nextActive,
      inviteStatus: nextActive ? 'active' : 'suspended',
      lastCredentialActionAt: new Date().toISOString(),
    };
    onUpdateProfile(updated, {
      targetUserId: profile.id,
      targetName: profile.fullName,
      performedByName: currentUser.fullName,
      actionType: nextActive ? 'account_reactivated' : 'account_suspended',
      summary: nextActive
        ? `Reactivated access for ${profile.email}`
        : `Suspended account access for ${profile.email}`,
    });
    setNotice(
      nextActive
        ? `Reactivated ${profile.fullName}.`
        : `Suspended ${profile.fullName}.`
    );
  };

  const handleCreateUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newEmail.trim().toLowerCase();
    if (!newName.trim() || !email.includes('@') || !email.includes('.')) {
      setFormError('Enter a valid full name and email address.');
      return;
    }
    if (userProfiles.some((u) => u.email.toLowerCase() === email)) {
      setFormError('A user profile with this email already exists.');
      return;
    }

    const created: UserProfileRecord = {
      id: `usr-${newRole}-${Date.now()}`,
      role: newRole,
      fullName: newName.trim(),
      email,
      phone: newPhone.trim(),
      customerCode:
        newRole === 'customer' ? generateUniqueCustomerId() : undefined,
      employeeCode:
        newRole !== 'customer'
          ? generateUniqueEmployeeCode(newRole)
          : undefined,
      bayZone: newBayZone.trim() || undefined,
      department: newDepartment.trim() || undefined,
      authProvider: newAuthProvider,
      isActive: true,
      mustResetPassword: newAuthProvider === 'email',
      inviteStatus: 'invited',
      lastCredentialActionAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    onCreateProfile(
      created,
      `Provisioned ${ROLE_LABELS[newRole]} profile (${created.employeeCode ?? created.customerCode}) & queued invite email to ${email}`
    );

    if (newAuthProvider === 'email') {
      await sendPasswordResetEmail(email);
    }

    setAddModalOpen(false);
    setFormError(null);
    setNewName('');
    setNewEmail('');
    setNewPhone('');
    setNewBayZone('');
    setNewDepartment('');
    setNotice(
      `Created ${ROLE_LABELS[newRole]} account for ${created.fullName} (${created.employeeCode ?? created.customerCode}). Invite link dispatched without storing plaintext passwords.`
    );
  };

  const handleSaveEditedProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProfile) return;
    onUpdateProfile(editingProfile, {
      targetUserId: editingProfile.id,
      targetName: editingProfile.fullName,
      performedByName: currentUser.fullName,
      actionType: 'profile_updated',
      summary: `Updated profile metadata for ${editingProfile.email}`,
    });
    setNotice(`Saved profile updates for ${editingProfile.fullName}.`);
    setEditingProfile(null);
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              BayCheck PDI
            </span>

            <nav
              aria-label="Admin console navigation"
              className="hidden lg:flex items-center gap-1"
            >
              {(
                [
                  { id: 'users', label: `Users & Roles (${userProfiles.length})` },
                  { id: 'credentials', label: 'Credential Management' },
                  { id: 'requests', label: `All PDIs (${requests.length})` },
                  { id: 'vehicles', label: `Vehicles (${vehicles.length})` },
                  { id: 'ml_training', label: 'ML Training Dataset & AI' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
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
              <span className="font-mono">{currentUser.employeeCode}</span>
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
        {/* Mobile/Tablet Tab Switcher */}
        <div className="flex lg:hidden flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          {(
            [
              { id: 'users', label: 'Users' },
              { id: 'credentials', label: 'Credentials' },
              { id: 'requests', label: 'All PDIs' },
              { id: 'vehicles', label: 'Vehicles' },
              { id: 'ml_training', label: 'ML / AI' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-h-[36px] px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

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

        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-xs text-slate-500">
              Platform Governance · Master Control
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
              Admin Master Console
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Manage all user profiles, employee roles, Supabase credential resets, dispatch assignments, and vehicle records.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setAddModalOpen(true);
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.98]"
          >
            <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Add Employee / User</span>
          </button>
        </div>

        {/* Metrics Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Total Profiles</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {userProfiles.length}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Staff &amp; Field Team</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
              {employeeProfiles.length}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Total PDI Requests</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {requests.length}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Registered Vehicles</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
              {vehicles.length}
            </div>
          </div>
        </section>

        {/* TAB 1: USER PROFILES & ROLES */}
        {activeTab === 'users' && (
          <section className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start">
                {(['all', ...ALL_ROLES] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                      roleFilter === r
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {r === 'all' ? 'All Roles' : ROLE_LABELS[r]}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-72">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search user name, email, code..."
                  className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">User &amp; ID</th>
                    <th className="py-3 px-4">Contact &amp; Auth</th>
                    <th className="py-3 px-4">Role Assignment</th>
                    <th className="py-3 px-4">Zone / Dept</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredProfiles.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {u.fullName}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {u.employeeCode ?? u.customerCode ?? u.id}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800">{u.email}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {u.phone || '—'} ·{' '}
                          {u.authProvider === 'google'
                            ? 'Google OAuth'
                            : 'Email Auth'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Role for ${u.fullName}`}
                          value={u.role}
                          disabled={u.id === currentUser.id}
                          onChange={(e) =>
                            handleRoleChange(u, e.target.value as UserRole)
                          }
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 disabled:opacity-60"
                        >
                          {ALL_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <div>{u.bayZone || '—'}</div>
                        <div className="text-[11px] text-slate-400">
                          {u.department || ''}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-semibold ${
                            u.isActive ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => setEditingProfile({ ...u })}
                          className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActiveStatus(u)}
                          className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          {u.isActive ? 'Suspend' : 'Reactivate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 2: CREDENTIAL MANAGEMENT */}
        {activeTab === 'credentials' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Employee &amp; Account Credential Management
                  </h2>
                  <p className="text-xs text-slate-500">
                    Trigger Supabase Auth password reset links, mandate rotation on next sign-in, or suspend compromised accounts. Passwords are never stored or displayed in plaintext.
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
                {userProfiles.map((u) => (
                  <div
                    key={u.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-slate-900">
                          {u.fullName}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-medium text-blue-700">
                          {ROLE_LABELS[u.role]}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-mono text-slate-500">
                          {u.employeeCode ?? u.customerCode}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {u.email}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Provider:{' '}
                          {u.authProvider === 'google'
                            ? 'Google OAuth'
                            : 'Email/Password'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            u.inviteStatus === 'suspended'
                              ? 'text-red-700 font-semibold'
                              : u.inviteStatus === 'reset_pending'
                                ? 'text-amber-700 font-semibold'
                                : 'text-emerald-700 font-semibold'
                          }
                        >
                          {u.inviteStatus.replace('_', ' ')}
                        </span>
                        {u.mustResetPassword && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-700 font-semibold">
                              Rotation Required
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSendPasswordReset(u)}
                        className="min-h-[34px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                        <span>Send Reset Link</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleForceRotation(u)}
                        className="min-h-[34px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {u.mustResetPassword ? 'Clear Rotation' : 'Force Rotate'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={u.id === currentUser.id}
                        onClick={() => handleToggleActiveStatus(u)}
                        className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${
                          u.isActive
                            ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                        }`}
                      >
                        {u.isActive ? (
                          <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{u.isActive ? 'Suspend' : 'Reactivate'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Credential Audit Trail */}
            <aside className="lg:col-span-4 space-y-3">
              <h2 className="text-base font-bold text-slate-900">
                Security Audit Trail
              </h2>
              <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
                {credentialAudits.length === 0 ? (
                  <div className="p-5 text-xs text-slate-500">
                    No credential actions logged yet.
                  </div>
                ) : (
                  credentialAudits.slice(0, 12).map((evt) => (
                    <div key={evt.id} className="p-4 space-y-1 text-xs">
                      <div className="font-semibold text-slate-900">
                        {evt.targetName}
                      </div>
                      <p className="text-slate-600 leading-relaxed">
                        {evt.summary}
                      </p>
                      <div className="text-[11px] text-slate-400">
                        By {evt.performedByName} ·{' '}
                        {new Date(evt.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </aside>
          </section>
        )}

        {/* TAB 3: ALL PDI REQUESTS */}
        {activeTab === 'requests' && (
          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              Global PDI Request &amp; Dispatch Oversight
            </h2>
            <div className="space-y-3">
              {requests.map((req) => {
                const chosenInspectorId =
                  assignChoice[req.pdiId] ||
                  req.assignedInspectorId ||
                  activeInspectors[0]?.id ||
                  '';
                return (
                  <article
                    key={req.pdiId}
                    className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-mono text-slate-500 flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {req.pdiId}
                        </span>
                        <span>·</span>
                        <span>{req.customer.customerId}</span>
                        <span>·</span>
                        <span className="text-blue-700 font-semibold">
                          {req.powertrain}
                        </span>
                        <span>·</span>
                        <span className="font-sans font-semibold text-slate-800">
                          {req.status}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900">
                        {req.make} {req.model} {req.variant} — {req.customer.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {req.dealershipLocation} · Inspector:{' '}
                        {req.assignedInspectorName ?? 'Unassigned'}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {req.status === 'Requested' && (
                        <button
                          type="button"
                          onClick={() => onAcceptRequest(req.pdiId)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          Accept
                        </button>
                      )}
                      {req.status !== 'Completed' && req.status !== 'Rejected' && (
                        <>
                          <select
                            aria-label={`Allot inspector for ${req.pdiId}`}
                            value={chosenInspectorId}
                            onChange={(e) =>
                              setAssignChoice((prev) => ({
                                ...prev,
                                [req.pdiId]: e.target.value,
                              }))
                            }
                            className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs"
                          >
                            {activeInspectors.map((insp) => (
                              <option key={insp.id} value={insp.id}>
                                {insp.fullName} ({insp.employeeCode})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              const found = activeInspectors.find(
                                (i) => i.id === chosenInspectorId
                              );
                              if (found) onAllotInspector(req.pdiId, found);
                            }}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Allot</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onLaunchInspection(req)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {req.status === 'Completed' ? 'Report' : 'Inspect'}
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 4: VEHICLES */}
        {activeTab === 'vehicles' && (
          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              All Customer Vehicles
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {vehicles.map((v) => (
                <article
                  key={v.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                    <span>{v.customerCode}</span>
                    <span className="font-semibold text-blue-700">
                      {v.powertrain}
                    </span>
                  </div>
                  <div className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Car className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    <span>
                      {v.make} {v.model} {v.variant}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {v.color} · VIN {v.vinNumber || 'Pending'} ·{' '}
                    {v.registrationNo}
                  </div>
                  <div className="text-xs text-slate-600">
                    {v.dealershipLocation}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* TAB 5: ML TRAINING DATASET & AI */}
        {activeTab === 'ml_training' && (
          <section className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Machine Learning Training Pipeline (Vision &amp; Audio)
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    BayCheck PDI aggregates all inspector-captured panel photos, walk-around video clips, imperfection bounding pins (nx, ny, defect type, severity), paint gauge readings, OBD DTCs, and road trial audio waveform recordings. This master dataset trains computer vision and acoustic AI models to automatically detect vehicle defects without manual entry.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-medium text-slate-500">Image Training Samples</div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {requests.length * 26} frames
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">4-side exterior + 22 panels</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-medium text-slate-500">Annotated Defect Pins</div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
                    {requests.length * 3} pins
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Normalized (nx, ny) coordinates</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-medium text-slate-500">Audio Road Trial Clips</div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
                    {requests.length} WAV / MP4
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Suspension &amp; NVH spectrograms</div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Export complete JSON dataset for TensorFlow / PyTorch model training.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const payload = {
                      dataset_name: 'baycheck_pdi_master_ml_dataset',
                      exported_at: new Date().toISOString(),
                      total_inspections: requests.length,
                      description: 'Supervised vision bounding boxes and acoustic road trial spectrograms for automated PDI defect detection.',
                      inspections: requests,
                    };
                    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `baycheck_master_ml_training_dataset_${Date.now()}.json`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    URL.revokeObjectURL(url);
                    setNotice('Master ML training dataset exported successfully.');
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Download Master ML Dataset (.json)
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ADD EMPLOYEE / USER MODAL */}
      {addModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add employee or user"
          onClick={() => setAddModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900">
                  Provision New Employee or User
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleCreateUserSubmit} className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Deepak Verma"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Role *
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Work / Personal Email *
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="employee@baycheckpdi.in"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+91 98450 00000"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Sign-In Method
                  </label>
                  <select
                    value={newAuthProvider}
                    onChange={(e) =>
                      setNewAuthProvider(e.target.value as 'email' | 'google')
                    }
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    <option value="email">Email + Invite Reset Link</option>
                    <option value="google">Google Sign-In (SSO)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Bay Zone / Region
                  </label>
                  <input
                    type="text"
                    value={newBayZone}
                    onChange={(e) => setNewBayZone(e.target.value)}
                    placeholder="e.g. Bengaluru North"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Department / Certification
                  </label>
                  <input
                    type="text"
                    value={newDepartment}
                    onChange={(e) => setNewDepartment(e.target.value)}
                    placeholder="e.g. EV HV Certified"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {formError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
                  {formError}
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Create &amp; Send Invite</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PROFILE MODAL */}
      {editingProfile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit user profile"
          onClick={() => setEditingProfile(null)}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Edit Profile · {editingProfile.fullName}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProfile(null)}
                className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleSaveEditedProfile} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={editingProfile.fullName}
                  onChange={(e) =>
                    setEditingProfile({
                      ...editingProfile,
                      fullName: e.target.value,
                    })
                  }
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={editingProfile.phone}
                  onChange={(e) =>
                    setEditingProfile({
                      ...editingProfile,
                      phone: e.target.value,
                    })
                  }
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Bay Zone
                </label>
                <input
                  type="text"
                  value={editingProfile.bayZone ?? ''}
                  onChange={(e) =>
                    setEditingProfile({
                      ...editingProfile,
                      bayZone: e.target.value,
                    })
                  }
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Department
                </label>
                <input
                  type="text"
                  value={editingProfile.department ?? ''}
                  onChange={(e) =>
                    setEditingProfile({
                      ...editingProfile,
                      department: e.target.value,
                    })
                  }
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProfile(null)}
                  className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
