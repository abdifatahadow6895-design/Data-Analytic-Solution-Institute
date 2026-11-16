import { useMemo, useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import api from '@/services/api';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const tokenFromQuery = useMemo(() => params.get('token') ?? '', [params]);
  const [token, setToken] = useState(tokenFromQuery);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!token.trim()) {
      setError('Reset token is required.');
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

    setLoading(true);
    try {
      const { data } = await api.post<{ success: boolean; message: string }>('/auth/reset-password', {
        token: token.trim(),
        password,
      });
      setSuccess(data.message);
      setTimeout(() => navigate('/login', { replace: true }), 1500);
    } catch (err) {
      if (isAxiosError(err)) {
        setError(
          (err.response?.data as { message?: string } | undefined)?.message ??
            'Unable to reset password.',
        );
      } else {
        setError('Unable to reset password.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#eef2ff] via-white to-[#e0f2fe] px-6 py-12">
      <div className="w-full max-w-md rounded-3xl border border-navy/8 bg-white p-8 shadow-xl shadow-violet/10">
        <div className="flex justify-center">
          <InstitutionalLogo size="lg" variant="mark" linkToHome />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-navy">Reset password</h1>
        <p className="mt-2 text-sm text-navy/60">Choose a new password for your account.</p>

        <form className="mt-7 space-y-4" onSubmit={onSubmit}>
          {!tokenFromQuery ? (
            <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
              Reset token
              <input
                className="mt-1.5 w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 text-sm outline-none focus:border-violet"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
            </label>
          ) : null}

          <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
            New password
            <div className="relative mt-1.5">
              <input
                className="w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 pr-11 text-sm outline-none focus:border-violet"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-navy/45"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
            Confirm password
            <input
              className="mt-1.5 w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 text-sm outline-none focus:border-violet"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </label>

          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          ) : null}
          {success ? (
            <p className="rounded-lg border border-green/30 bg-green/10 px-3 py-2 text-sm text-green">{success}</p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-violet to-royal px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {loading ? 'Updating…' : 'Update password'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-navy/55">
          <Link to="/login" className="font-semibold text-violet hover:underline">
            Back to Student Login
          </Link>
        </p>
      </div>
    </div>
  );
}
