import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { useAuth } from '@/context/AuthContext';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import { EducationalIllustration } from '@/components/branding/EducationalIllustration';
import { APP_NAME, APP_SLOGAN } from '@/utils/constants';

export function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/student/catalog" replace />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (fullName.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address (for example a Gmail address).');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirmation do not match.');
      return;
    }
    if (!acceptTerms) {
      setError('Please accept the Terms and Conditions to continue.');
      return;
    }

    setLoading(true);
    try {
      await register(fullName.trim(), email.trim(), password);
      setSuccess('Account created successfully. Redirecting to the course catalogue…');
      navigate('/student/catalog', { replace: true });
    } catch (err) {
      if (isAxiosError(err)) {
        const status = err.response?.status;
        const message = (err.response?.data as { message?: string } | undefined)?.message;
        if (status === 409) {
          setError(message ?? 'An account with this email already exists.');
        } else if (status === 403) {
          setError('Public registration creates student accounts only.');
        } else if (status === 429) {
          setError('Too many attempts. Please try again later.');
        } else {
          setError(message ?? 'Registration failed. Please check your details and try again.');
        }
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#eef2ff] via-white to-[#e0f2fe] px-6 py-12">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-16 top-10 h-64 w-64 rounded-full bg-violet/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 bottom-10 h-72 w-72 rounded-full bg-royal/15 blur-3xl"
      />

      <div className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-navy/8 bg-white shadow-xl shadow-violet/10 lg:grid-cols-2">
        <div className="hidden flex-col justify-between bg-gradient-to-br from-navy via-[#1e3a8a] to-violet p-10 text-white lg:flex">
          <div>
            <InstitutionalLogo size="md" variant="lockup" inverted linkToHome />
            <h2 className="mt-8 text-3xl font-bold leading-tight">
              Start your analytics learning journey
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/75">
              Create a private student account at {APP_NAME}. Teacher, Admin and Super Admin accounts
              are provisioned by authorised staff only.
            </p>
          </div>
          <EducationalIllustration scene="learning" className="mx-auto mt-8 h-44 w-auto" />
          <p className="text-xs text-white/55">{APP_SLOGAN}</p>
        </div>

        <div className="p-8 sm:p-10">
          <div className="mb-6 flex justify-center lg:hidden">
            <InstitutionalLogo size="lg" variant="mark" linkToHome />
          </div>
          <h1 className="text-2xl font-bold text-navy">Create student account</h1>
          <p className="mt-2 text-sm text-navy/60">
            Registration always assigns the <strong>student</strong> role on the server.
          </p>

          <form className="mt-7 space-y-4" onSubmit={onSubmit} noValidate>
            <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
              Full name
              <input
                className="mt-1.5 w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 text-sm outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/20"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
                required
                minLength={2}
              />
            </label>

            <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
              Email address
              <input
                className="mt-1.5 w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 text-sm outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/20"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="name@gmail.com"
                required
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
                  autoComplete="new-password"
                  required
                  minLength={8}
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

            <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
              Confirm password
              <div className="relative mt-1.5">
                <input
                  className="w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 pr-11 text-sm outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/20"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-navy/45 hover:text-navy"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? 'Hide confirmation' : 'Show confirmation'}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <label className="flex items-start gap-2 text-sm text-navy/70">
              <input
                type="checkbox"
                className="mt-1 rounded border-navy/20"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
              />
              <span>
                I accept the{' '}
                <span className="font-semibold text-navy">Terms and Conditions</span> for student
                accounts at {APP_NAME}.
              </span>
            </label>

            {error ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {error}
              </p>
            ) : null}
            {success ? (
              <p className="rounded-lg border border-green/30 bg-green/10 px-3 py-2 text-sm text-green" role="status">
                {success}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-violet to-royal px-4 py-3 text-sm font-semibold text-white shadow-md shadow-violet/25 disabled:opacity-60"
            >
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-navy/55">
            Already have a student account?{' '}
            <Link to="/login" className="font-semibold text-violet hover:underline">
              Student Login
            </Link>
          </p>
          <Link to="/" className="mt-3 block text-center text-sm font-medium text-navy/50 hover:text-navy">
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
