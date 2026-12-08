import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Shield } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { useAuth } from '@/context/AuthContext';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import api from '@/services/api';
import { APP_NAME, APP_SLOGAN } from '@/utils/constants';
import type { UserRole } from '@/types';
import { roleHomePath } from '@/utils/roles';

const PUBLIC_APP = import.meta.env.VITE_PUBLIC_APP_URL ?? 'http://localhost:5173';

const previews: { role: UserRole; label: string; path: string; blurb: string }[] = [
  {
    role: 'super_admin',
    label: 'Preview Super Admin console',
    path: '/super-admin/dashboard',
    blurb: 'DEV only — sole management dashboard for the institute',
  },
];

const allowed: UserRole[] = ['super_admin'];

export function LoginPage() {
  const { isAuthenticated, isPreview, session, login, previewAs, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [firstSetupOpen, setFirstSetupOpen] = useState(false);
  const registered = Boolean((location.state as { registered?: boolean } | null)?.registered);

  useEffect(() => {
    let cancelled = false;
    void api
      .get('/auth/initial-super-admin/availability')
      .then((res) => {
        if (!cancelled && res.data?.data?.open === true) {
          setFirstSetupOpen(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFirstSetupOpen(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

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
          `Teachers and students must sign in at the public app (${PUBLIC_APP}). Only Super Admin uses this portal.`,
        );
        return;
      }
      navigate(roleHomePath(user.role), { replace: true });
    } catch (err) {
      if (isAxiosError(err)) {
        const status = err.response?.status;
        const message = (err.response?.data as { message?: string } | undefined)?.message;
        if (status === 403) {
          setError(message ?? 'Account is suspended or not allowed to sign in here.');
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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#070d1a] via-[#0B1F4A] to-[#132a5c] px-6 py-12">
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-white/95 p-8 shadow-2xl">
        <div className="mb-6 flex justify-center">
          <InstitutionalLogo size="lg" variant="mark" />
        </div>
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#0B1F4A]/15 bg-[#F4F7FB] px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#0B1F4A]">
          <Shield size={12} /> Super Admin access
        </div>
        <h1 className="text-2xl font-bold text-navy">Super Admin Login</h1>
        <p className="mt-2 text-sm text-navy/60">
          {APP_NAME} — the sole management dashboard for the institute. {APP_SLOGAN}
        </p>

        {registered ? (
          <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
            Your Super Admin account is ready. Sign in with the email and password you just created.
          </p>
        ) : null}

        <form className="mt-7 space-y-4" onSubmit={onSubmit}>
          <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
            Email
            <input
              className="mt-1.5 w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 text-sm outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/20"
              type="email"
              placeholder="Your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
            />
          </label>

          <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
            Password
            <div className="relative mt-1.5">
              <input
                className="w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 pr-11 text-sm outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/20"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-navy/45 hover:text-navy"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <div className="flex justify-end">
            <Link to="/auth/forgot-password" className="text-xs font-semibold text-violet hover:underline">
              Forgot Password?
            </Link>
          </div>

          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-[#0B1F4A] to-[#1565C0] px-4 py-3 text-sm font-semibold text-white shadow-md disabled:opacity-60"
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        {firstSetupOpen ? (
          <p className="mt-6 text-center text-sm text-navy/70">
            First institution owner?{' '}
            <Link to="/auth/setup" className="font-semibold text-violet hover:underline">
              Create First Super Admin Account
            </Link>
          </p>
        ) : null}

        {import.meta.env.DEV ? (
          <div className="mt-8 border-t border-navy/10 pt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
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
                  className="flex w-full flex-col rounded-lg border border-dashed border-amber-300 bg-amber-50 px-4 py-3 text-left"
                >
                  <span className="text-sm font-semibold text-navy">{item.label}</span>
                  <span className="mt-0.5 text-xs text-navy/50">{item.blurb}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <p className="mt-6 text-center text-sm text-navy/55">
          Student or teacher?{' '}
          <a href={`${PUBLIC_APP}/login`} className="font-semibold text-violet hover:underline">
            Public app login
          </a>
        </p>
      </div>
    </div>
  );
}
