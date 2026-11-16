import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import api from '@/services/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setDevToken(null);
    setLoading(true);
    try {
      const { data } = await api.post<{
        success: boolean;
        message: string;
        data?: { resetToken?: string };
      }>('/auth/forgot-password', { email: email.trim() });
      setMessage(data.message);
      if (data.data?.resetToken) {
        setDevToken(data.data.resetToken);
      }
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 429) {
        setError('Too many attempts. Please try again later.');
      } else {
        setError('Unable to process the request. Please try again.');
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
        <h1 className="mt-5 text-2xl font-bold text-navy">Forgot Password</h1>
        <p className="mt-2 text-sm text-navy/60">
          Enter your account email. If it exists, a reset token will be prepared. Email delivery is
          not connected yet — development builds may show a reset link below.
        </p>

        <form className="mt-7 space-y-4" onSubmit={onSubmit}>
          <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
            Email address
            <input
              className="mt-1.5 w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 text-sm outline-none focus:border-violet focus:ring-2 focus:ring-violet/20"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>

          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          ) : null}
          {message ? (
            <p className="rounded-lg border border-green/30 bg-green/10 px-3 py-2 text-sm text-green">{message}</p>
          ) : null}
          {devToken ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Development reset link:{' '}
              <Link className="font-semibold underline" to={`/reset-password?token=${encodeURIComponent(devToken)}`}>
                Continue to reset password
              </Link>
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-violet to-royal px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {loading ? 'Submitting…' : 'Send reset instructions'}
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
