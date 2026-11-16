import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import api from '@/services/api';

/**
 * Admin/Super Admin forgot-password UI.
 * Uses the shared backend reset workflow. No public admin registration exists.
 */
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
        setError('Unable to process the request.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050914] px-6 py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0b1224] p-8 shadow-xl">
        <div className="flex justify-center">
          <InstitutionalLogo size="lg" variant="mark" inverted />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-white">Forgot Password</h1>
        <p className="mt-2 text-sm text-slate-400">
          Request a password reset for an existing Admin or Super Admin account. Email delivery is
          pending — development builds may expose a reset token.
        </p>

        <form className="mt-7 space-y-4" onSubmit={onSubmit}>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
            Email address
            <input
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#111827] px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-400"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          {error ? (
            <p className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>
          ) : null}
          {message ? (
            <p className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{message}</p>
          ) : null}
          {devToken ? (
            <p className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
              Development token issued. Use the shared reset API or public reset page with this token
              to complete the change.
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {loading ? 'Submitting…' : 'Request reset'}
          </button>
        </form>

        <Link to="/auth/login" className="mt-6 block text-center text-sm font-medium text-slate-400 hover:text-white">
          Back to admin login
        </Link>
      </div>
    </div>
  );
}
