import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, Wrench } from 'lucide-react';
import { TechnicianSession } from '../types/pdi';
import { APP_BUILD_METADATA } from '../config/appConfig';

interface TechnicianLoginPageProps {
  onLogin: (session: TechnicianSession) => void;
}

function deriveNameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? 'Technician';
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function TechnicianLoginPage({ onLogin }: TechnicianLoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@') || !trimmedEmail.includes('.')) {
      setError('Enter a valid technician email address.');
      return;
    }
    if (password.trim().length < 6) {
      setError('Enter your technician password (minimum 6 characters).');
      return;
    }

    setError(null);
    onLogin({
      technicianId: `TECH-${trimmedEmail.slice(0, 3).toUpperCase()}42`,
      name: deriveNameFromEmail(trimmedEmail),
      email: trimmedEmail,
      bayZone: 'Bengaluru Field Ops',
    });
  };

  const handleQuickFieldSignIn = () => {
    setError(null);
    onLogin({
      technicianId: 'TECH-BLR-018',
      name: 'Arjun Menon',
      email: 'arjun.menon@baycheck.app',
      bayZone: 'Bengaluru Field Ops',
    });
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 flex flex-col">
      {/* Minimal Single-Zone Header */}
      <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900">
          BayCheck PDI
        </span>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          v{APP_BUILD_METADATA.fullVersion} · {APP_BUILD_METADATA.envBadgeLabel}
        </span>
      </header>

      {/* Main Split Login Canvas */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Context Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="text-xs font-medium text-blue-700">
            Field Pre-Delivery Inspection Workspace
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight text-balance">
            Sign in to view your allotted PDI requests
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
            Every assigned inspection carries a unique PDI ID linked directly to the customer record, with powertrain-specific EV and ICE checklists, live camera capture, and instant executive reporting.
          </p>

          <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <div className="font-semibold text-slate-900 inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>Verified PDI &amp; Customer IDs</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Every request binds a unique PDI ID to a Customer ID with name, email, and phone number.
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-slate-900 inline-flex items-center gap-2">
                <Wrench className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>EV &amp; ICE Adaptive Checklists</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                EV jobs switch automatically to high-voltage battery &amp; charging checks while sharing common chassis, brakes, steering, and panel audits.
              </p>
            </div>
          </div>
        </div>

        {/* Right Sign-In Card */}
        <div className="lg:col-span-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm max-w-md lg:ml-auto w-full">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Technician Sign In
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Use your assigned field technician credentials to load today&apos;s allotted inspection queue.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="tech-login-email"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Technician Email
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="tech-login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="technician@company.com"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="tech-login-password"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="tech-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-md text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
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
                  className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-[0.98]"
              >
                <span>Sign In to Technician Account</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            <div className="mt-5 pt-5 border-t border-slate-200">
              <button
                type="button"
                onClick={handleQuickFieldSignIn}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
              >
                Continue as Field Technician (Arjun Menon · Preview)
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
