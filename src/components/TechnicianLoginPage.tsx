import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Car,
  ClipboardCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  Shield,
  ShieldCheck,
  User,
  Wrench,
} from 'lucide-react';
import { UserProfileRecord } from '../types/pdi';
import { APP_BUILD_METADATA } from '../config/appConfig';
import { ROLE_LABELS } from '../data/rbacSeedData';
import { generateUniqueCustomerId } from '../data/pdiRequestsData';
import {
  isSupabaseWebConfigured,
  sendPasswordResetEmail,
  signInWithEmailPassword,
  signInWithGoogleOAuth,
  signUpCustomerWithEmail,
} from '../services/supabaseWebClient';

interface TechnicianLoginPageProps {
  userProfiles: UserProfileRecord[];
  onAuthenticated: (profile: UserProfileRecord) => void;
  onRegisterCustomerProfile: (profile: UserProfileRecord) => void;
}

type AuthTab = 'signin' | 'signup';

function GoogleGMark() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.94 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76Z"
      />
    </svg>
  );
}

export function TechnicianLoginPage({
  userProfiles,
  onAuthenticated,
  onRegisterCustomerProfile,
}: TechnicianLoginPageProps) {
  const [tab, setTab] = useState<AuthTab>('signin');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [googlePreviewOpen, setGooglePreviewOpen] = useState(false);
  const [googlePreviewEmail, setGooglePreviewEmail] = useState('');
  const [googlePreviewName, setGooglePreviewName] = useState('');

  const supabaseReady = isSupabaseWebConfigured();

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@') || !trimmedEmail.includes('.')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Enter your password (minimum 6 characters).');
      return;
    }

    setBusy(true);
    try {
      if (supabaseReady) {
        const res = await signInWithEmailPassword(trimmedEmail, password);
        if (res.error) {
          setError(res.error);
          return;
        }
        if (res.profile) {
          if (!res.profile.isActive) {
            setError(
              'This account is currently suspended. Contact your System Administrator.'
            );
            return;
          }
          onAuthenticated(res.profile);
          return;
        }
      }

      const matched = userProfiles.find(
        (u) => u.email.toLowerCase() === trimmedEmail
      );
      if (!matched) {
        setError(
          'No account found for this email. Switch to Customer Sign Up or select a preview role below.'
        );
        return;
      }
      if (!matched.isActive) {
        setError(
          'This account has been suspended by an administrator. Contact support to reactivate.'
        );
        return;
      }
      onAuthenticated(matched);
    } finally {
      setBusy(false);
    }
  };

  const handleCustomerSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@') || !trimmedEmail.includes('.')) {
      setError('Enter a valid email address.');
      return;
    }
    if (trimmedPhone.length < 8) {
      setError('Enter a valid mobile / WhatsApp phone number.');
      return;
    }
    if (password.length < 8) {
      setError('Choose a password with at least 8 characters.');
      return;
    }

    setBusy(true);
    try {
      if (supabaseReady) {
        const res = await signUpCustomerWithEmail({
          fullName: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          password,
        });
        if (res.error) {
          setError(res.error);
          return;
        }
        if (res.requiresEmailConfirmation) {
          setNotice(
            `Verification email sent to ${trimmedEmail}. Confirm your inbox, then sign in.`
          );
          setTab('signin');
          return;
        }
        if (res.profile) {
          onRegisterCustomerProfile(res.profile);
          onAuthenticated(res.profile);
          return;
        }
      }

      const existing = userProfiles.find(
        (u) => u.email.toLowerCase() === trimmedEmail
      );
      if (existing) {
        setError(
          'An account with this email already exists. Please sign in instead.'
        );
        return;
      }

      // Self-registration strictly creates a 'customer' profile (least privilege)
      const newCustomer: UserProfileRecord = {
        id: `usr-cust-${Date.now()}`,
        role: 'customer',
        customerCode: generateUniqueCustomerId(),
        fullName: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        authProvider: 'email',
        isActive: true,
        mustResetPassword: false,
        inviteStatus: 'active',
        createdAt: new Date().toISOString(),
      };
      onRegisterCustomerProfile(newCustomer);
      onAuthenticated(newCustomer);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleButton = async () => {
    setError(null);
    setNotice(null);
    if (supabaseReady) {
      setBusy(true);
      const { error: oauthErr } = await signInWithGoogleOAuth();
      setBusy(false);
      if (oauthErr) {
        setError(oauthErr);
      }
      return;
    }
    setGooglePreviewOpen((prev) => !prev);
  };

  const handleGooglePreviewContinue = (profile?: UserProfileRecord) => {
    setError(null);
    if (profile) {
      if (!profile.isActive) {
        setError('This Google account is suspended.');
        return;
      }
      onAuthenticated(profile);
      return;
    }
    const gEmail = googlePreviewEmail.trim().toLowerCase();
    const gName = googlePreviewName.trim();
    if (!gEmail || !gEmail.includes('@')) {
      setError('Enter a valid Google email to continue.');
      return;
    }
    const existing = userProfiles.find((u) => u.email.toLowerCase() === gEmail);
    if (existing) {
      if (!existing.isActive) {
        setError('This account is suspended.');
        return;
      }
      onAuthenticated(existing);
      return;
    }
    const created: UserProfileRecord = {
      id: `usr-google-${Date.now()}`,
      role: 'customer',
      customerCode: generateUniqueCustomerId(),
      fullName:
        gName ||
        gEmail
          .split('@')[0]
          .split(/[._-]+/)
          .filter(Boolean)
          .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
          .join(' '),
      email: gEmail,
      phone: '',
      authProvider: 'google',
      isActive: true,
      mustResetPassword: false,
      inviteStatus: 'active',
      createdAt: new Date().toISOString(),
    };
    onRegisterCustomerProfile(created);
    onAuthenticated(created);
  };

  const handleForgotPassword = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Enter your email address first to receive a password reset link.');
      return;
    }
    setError(null);
    setBusy(true);
    const res = await sendPasswordResetEmail(trimmedEmail);
    setBusy(false);
    if (!res.ok) {
      setError(res.message);
    } else {
      setNotice(res.message);
    }
  };

  const quickPreviewAccounts = [
    userProfiles.find((u) => u.role === 'customer' && u.isActive),
    userProfiles.find((u) => u.role === 'manager' && u.isActive),
    userProfiles.find((u) => u.role === 'inspector' && u.isActive),
    userProfiles.find((u) => u.role === 'technician' && u.isActive),
    userProfiles.find((u) => u.role === 'admin' && u.isActive),
  ].filter((u): u is UserProfileRecord => Boolean(u));

  const googleAccounts = userProfiles.filter(
    (u) => u.authProvider === 'google' && u.isActive
  );

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 flex flex-col">
      {/* Clean Single-Line Header */}
      <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          BayCheck PDI
        </span>
        <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
          v{APP_BUILD_METADATA.fullVersion} · {APP_BUILD_METADATA.envBadgeLabel}
        </span>
      </header>

      {/* Main Split Portal */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start lg:items-center">
        {/* Left Role Architecture Summary */}
        <div className="lg:col-span-6 space-y-6">
          <div className="text-xs font-medium text-blue-700">
            Unified Vehicle Pre-Delivery Inspection Platform
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight text-balance">
            One login for Customers, Managers, Inspectors &amp; Admins
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
            Every account is backed by Supabase Authentication &amp; role-based profiles. Customers register vehicles, request PDIs, and download reports; Managers accept and allot jobs; Inspectors execute EV &amp; ICE field audits; Admins govern profiles and credentials.
          </p>

          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <div className="font-semibold text-slate-900 inline-flex items-center gap-2">
                <Car className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>Customer Dashboard</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Sign up with Google or email, add vehicles, book PDIs with unique IDs, and view completed reports.
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-slate-900 inline-flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>Manager Dispatch</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Review incoming customer requests, accept bookings, and allot inspections to certified inspectors.
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-slate-900 inline-flex items-center gap-2">
                <Wrench className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>Inspector &amp; Technician</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Open allotted jobs with adaptive EV or ICE checklists, live camera capture, and instant reports.
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-slate-900 inline-flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>Admin Master Console</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Manage user roles, employee directory, password resets, account access, and audit trails.
              </p>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-sm max-w-md lg:ml-auto w-full">
            {/* Segmented Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => {
                  setTab('signin');
                  setError(null);
                  setNotice(null);
                }}
                className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  tab === 'signin'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('signup');
                  setError(null);
                  setNotice(null);
                }}
                className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  tab === 'signup'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Customer Sign Up
              </button>
            </div>

            <div className="mb-4">
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                {tab === 'signin'
                  ? 'Sign in to BayCheck PDI'
                  : 'Create your Customer Account'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tab === 'signin'
                  ? 'Your role dashboard opens automatically after authentication.'
                  : 'Register to add vehicles, request PDIs, and access your inspection reports.'}
              </p>
            </div>

            {/* Google Sign-In / Sign-Up Button */}
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleButton}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer active:scale-[0.98]"
            >
              <GoogleGMark />
              <span>
                {tab === 'signin'
                  ? 'Continue with Google'
                  : 'Sign up with Google'}
              </span>
            </button>

            {/* Preview Google Account Chooser when Supabase env vars aren't wired in browser */}
            {googlePreviewOpen && !supabaseReady && (
              <div className="mt-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
                <div className="text-xs font-semibold text-slate-700">
                  Choose a Google account (preview mode)
                </div>
                <div className="space-y-1.5">
                  {googleAccounts.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => handleGooglePreviewContinue(acc)}
                      className="w-full text-left px-3 py-2 rounded-lg bg-white border border-slate-200 hover:border-blue-400 transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {acc.fullName}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {acc.email}
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-blue-700 shrink-0">
                        {ROLE_LABELS[acc.role]}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <div className="text-[11px] font-medium text-slate-600">
                    Or sign up with a new Google email:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={googlePreviewName}
                      onChange={(e) => setGooglePreviewName(e.target.value)}
                      placeholder="Full name"
                      className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
                    />
                    <input
                      type="email"
                      value={googlePreviewEmail}
                      onChange={(e) => setGooglePreviewEmail(e.target.value)}
                      placeholder="you@gmail.com"
                      className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleGooglePreviewContinue()}
                    className="w-full min-h-[36px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Continue with Google Email
                  </button>
                </div>
              </div>
            )}

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                or with email
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <form
              onSubmit={
                tab === 'signin' ? handleSignInSubmit : handleCustomerSignUp
              }
              className="space-y-3.5"
              noValidate
            >
              {tab === 'signup' && (
                <>
                  <div>
                    <label
                      htmlFor="auth-fullname"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <User
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-fullname"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Rohan Deshmukh"
                        className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="auth-phone"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Mobile / WhatsApp Number
                    </label>
                    <div className="relative">
                      <Phone
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-phone"
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98204 51732"
                        className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Password
                  </label>
                  {tab === 'signin' && (
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                    >
                      Reset password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      tab === 'signin' ? 'current-password' : 'new-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      tab === 'signin'
                        ? 'Enter password'
                        : 'Minimum 8 characters'
                    }
                    className="w-full min-h-[42px] pl-10 pr-11 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[34px] min-w-[34px] rounded-md text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800"
                >
                  {error}
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800"
                >
                  {notice}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-[0.98]"
              >
                <span>
                  {busy
                    ? 'Authenticating...'
                    : tab === 'signin'
                      ? 'Sign In'
                      : 'Create Customer Account'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            {/* Quick Role Switcher for Testing All 5 Dashboards */}
            <div className="mt-5 pt-4 border-t border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  Quick Role Preview
                </span>
                <span className="font-mono">5 Roles</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {quickPreviewAccounts.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => onAuthenticated(acc)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex items-center gap-2 text-xs">
                      <ClipboardCheck
                        className="w-3.5 h-3.5 text-blue-700 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-slate-900">
                        {ROLE_LABELS[acc.role]}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-600 truncate">
                        {acc.fullName}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500 shrink-0">
                      {acc.employeeCode ?? acc.customerCode}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
