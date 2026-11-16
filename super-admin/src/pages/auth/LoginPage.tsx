import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Shield } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { useAuth } from '@/context/AuthContext';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import { APP_NAME, APP_SLOGAN } from '@/utils/constants';
import type { UserRole } from '@/types';
import { roleHomePath } from '@/utils/roles';

const PUBLIC_APP = import.meta.env.VITE_PUBLIC_APP_URL ?? 'http://localhost:5173';

const previews: { role: UserRole; label: string; path: string; blurb: string }[] = [
  {
    role: 'super_admin',
    label: 'Preview Super Admin console',
    path: '/super-admin/dashboard',
    blurb: 'DEV only — full management UI including elevated controls',
  },
  {
    role: 'admin',
    label: 'Preview Admin console',
    path: '/super-admin/dashboard',
    blurb: 'DEV only — same management app; elevated controls hidden',
  },
];

const allowed: UserRole[] = ['admin', 'super_admin'];

export function LoginPage() {
  const { isAuthenticated, isPreview, session, login, previewAs, signOut } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if ((isAuthenticated || isPreview) && session && allowed.includes(session.user.role)) {
    return <Navigate to={roleHomePath(session.user.role)} replace />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      if (!allowed.includes(user.role)) {
        await signOut();
        setError(
          `Students and teachers must sign in on the main site (${PUBLIC_APP}/login).`,
        );
        return;
      }
      navigate(roleHomePath(user.role), { replace: true });
    } catch (err) {
      if (isAxiosError(err)) {
        const status = err.response?.status;
        const message = (err.response?.data as { message?: string } | undefined)?.message;
        if (status === 403) {
          setError(message ?? 'Account is suspended.');
        } else if (status === 429) {
          setError('Too many login attempts. Please try again later.');
        } else {
          setError(message ?? 'Invalid email or password');
        }
      } else {
        setError('Invalid email or password');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050914] px-6 py-12">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-violet-600/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-white/10 bg-[#0b1224]/95 p-8 shadow-2xl shadow-violet-900/30 backdrop-blur">
        <div className="flex justify-center">
          <InstitutionalLogo size="lg" variant="mark" inverted />
        </div>
        <div className="mt-4 flex justify-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-violet-200">
            <Shield size={12} /> Secure admin access
          </span>
        </div>
        <h1 className="mt-5 text-center text-2xl font-bold text-white">Management Login</h1>
        <p className="mt-2 text-center text-sm text-slate-400">
          {APP_NAME} Super Admin console. Admin and Super Admin sign in here. There is no public
          registration for these roles.
        </p>
        <p className="mt-1 text-center text-xs text-slate-500">{APP_SLOGAN}</p>

        <form className="mt-8 space-y-4" onSubmit={onSubmit}>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
            Email address
            <input
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#111827] px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>

          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
            Password
            <div className="relative mt-1.5">
              <input
                className="w-full rounded-xl border border-white/10 bg-[#111827] px-3.5 py-2.5 pr-11 text-sm text-white outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <div className="flex justify-end">
            <Link
              to="/auth/forgot-password"
              className="text-xs font-semibold text-violet-300 hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          {error ? (
            <p className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 disabled:opacity-60"
          >
            {loading ? 'Signing in…' : 'Sign In Securely'}
          </button>
        </form>

        {import.meta.env.DEV ? (
          <div className="mt-8 border-t border-white/10 pt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-300">
              Development preview only
            </p>
            <div className="mt-3 space-y-2">
              {previews.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => {
                    previewAs(item.role);
                    navigate(item.path);
                  }}
                  className="flex w-full flex-col rounded-lg border border-dashed border-amber-400/40 bg-amber-400/10 px-4 py-3 text-left"
                >
                  <span className="text-sm font-semibold text-white">{item.label}</span>
                  <span className="mt-0.5 text-xs text-slate-400">{item.blurb}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <a
          href={`${PUBLIC_APP}/login`}
          className="mt-6 block text-center text-sm font-medium text-slate-400 hover:text-white"
        >
          Student / Teacher login →
        </a>
        <a href={PUBLIC_APP} className="mt-2 block text-center text-sm font-medium text-slate-500 hover:text-white">
          Back to public website
        </a>
      </div>
    </div>
  );
}
