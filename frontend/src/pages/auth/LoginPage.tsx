import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { useAuth } from '@/context/AuthContext';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import { EducationalIllustration } from '@/components/branding/EducationalIllustration';
import { SiteStatusBanner } from '@/components/layout/SiteStatusBanner';
import { APP_SLOGAN } from '@/utils/constants';
import type { UserRole } from '@/types';
import { roleHomePath } from '@/utils/roles';

const SUPER_ADMIN_APP = import.meta.env.VITE_SUPER_ADMIN_APP_URL ?? 'http://localhost:5175';

const previews: { role: UserRole; label: string; path: string; blurb: string }[] = [
  {
    role: 'teacher',
    label: 'Preview Teacher UI',
    path: '/teacher',
    blurb: 'DEV only — not real authentication',
  },
  {
    role: 'student',
    label: 'Preview Student UI',
    path: '/student',
    blurb: 'DEV only — not real authentication',
  },
];

const allowed: UserRole[] = ['student', 'teacher'];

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
          `Super Admin must sign in at the management app (${SUPER_ADMIN_APP}).`,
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
    <div className="relative min-h-screen bg-gradient-to-br from-[#eef2ff] via-white to-[#e0f2fe]">
      <SiteStatusBanner />
      <div className="flex min-h-screen items-center justify-center overflow-hidden px-6 py-12">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-10 top-16 h-56 w-56 rounded-full bg-violet/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-8 bottom-8 h-64 w-64 rounded-full bg-royal/15 blur-3xl"
      />

      <div className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-navy/8 bg-white shadow-xl shadow-violet/10 lg:grid-cols-2">
        <div className="hidden flex-col justify-between bg-gradient-to-br from-navy via-[#132a5c] to-royal p-10 text-white lg:flex">
          <div>
            <InstitutionalLogo size="md" variant="lockup" inverted linkToHome />
            <h2 className="mt-8 text-3xl font-bold leading-tight">Welcome back to DASI</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/75">
              Sign in to your private student or teacher workspace. Institute management uses the
              separate Super Admin application.
            </p>
          </div>
          <EducationalIllustration scene="analytics" className="mx-auto mt-8 h-40 w-auto" />
          <p className="text-xs text-white/55">{APP_SLOGAN}</p>
        </div>

        <div className="p-8 sm:p-10">
          <div className="mb-6 flex justify-center lg:hidden">
            <InstitutionalLogo size="lg" variant="mark" linkToHome />
          </div>
          <h1 className="text-2xl font-bold text-navy">Student Login</h1>
          <p className="mt-2 text-sm text-navy/60">
            Teachers may also sign in here. Super Admin uses the management portal.
          </p>

          <form className="mt-7 space-y-4" onSubmit={onSubmit}>
            <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
              Email or phone number
              <input
                className="mt-1.5 w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 text-sm outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/20"
                type="text"
                placeholder="you@gmail.com or 07XXXXXXXX"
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
              <Link to="/forgot-password" className="text-xs font-semibold text-violet hover:underline">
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
              className="w-full rounded-xl bg-gradient-to-r from-violet to-royal px-4 py-3 text-sm font-semibold text-white shadow-md shadow-violet/25 disabled:opacity-60"
            >
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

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
            Need an account?{' '}
            <Link to="/register" className="font-semibold text-violet hover:underline">
              Create Student Account
            </Link>
            {' · '}
            <Link to="/register-and-pay" className="font-semibold text-violet hover:underline">
              Register and pay
            </Link>
            {' · '}
            <Link to="/register-teacher" className="font-semibold text-violet hover:underline">
              Teacher application
            </Link>
          </p>
          <p className="mt-3 text-center text-sm text-navy/50">
            Super Admin?{' '}
            <a href={`${SUPER_ADMIN_APP}/auth/login`} className="font-semibold text-violet hover:underline">
              Open Super Admin portal
            </a>
          </p>
          <Link to="/" className="mt-3 block text-center text-sm font-medium text-navy/50 hover:text-navy">
            Back to home
          </Link>
        </div>
      </div>
      </div>
    </div>
  );
}
