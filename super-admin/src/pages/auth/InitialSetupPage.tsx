import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { Shield } from 'lucide-react';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import api from '@/services/api';
import { APP_NAME } from '@/utils/constants';

const GENERIC_LINK_ERROR =
  'This setup link is invalid, expired, or no longer needed. If you already have an account, sign in.';
const GENERIC_CLOSED_ERROR =
  'First Super Admin registration is closed. If you already have an account, sign in.';

function readTokenFromFragment(): string {
  if (typeof window === 'undefined') return '';
  const hash = window.location.hash.replace(/^#/, '');
  const token = new URLSearchParams(hash).get('token')?.trim() ?? '';
  if (token && window.history.replaceState) {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  }
  return token;
}

export function InitialSetupPage() {
  const navigate = useNavigate();
  const [token] = useState(readTokenFromFragment);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    if (token) {
      void api
        .post('/auth/initial-super-admin/preview', { token })
        .then((res) => {
          if (res.data?.data?.validToken === true) {
            setFormOpen(true);
            setError(null);
            return;
          }
          setFormOpen(false);
          setError(GENERIC_LINK_ERROR);
        })
        .catch(() => {
          setFormOpen(false);
          setError(GENERIC_LINK_ERROR);
        });
      return;
    }

    void api
      .get('/auth/initial-super-admin/availability')
      .then((res) => {
        if (res.data?.data?.open === true) {
          setFormOpen(true);
          setError(null);
          return;
        }
        setFormOpen(false);
        setError(GENERIC_CLOSED_ERROR);
      })
      .catch(() => {
        setFormOpen(false);
        setError(GENERIC_CLOSED_ERROR);
      });
  }, [token]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (password !== passwordConfirm) {
      setError('Password confirmation does not match.');
      return;
    }
    setLoading(true);
    try {
      const payload: {
        fullName: string;
        email: string;
        password: string;
        passwordConfirm: string;
        token?: string;
      } = {
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        passwordConfirm,
      };
      if (token) payload.token = token;
      await api.post('/auth/initial-super-admin', payload);
      navigate('/auth/login', { replace: true, state: { registered: true } });
    } catch (err) {
      const status = isAxiosError(err) ? err.response?.status : undefined;
      if (status === 409) {
        setError(
          isAxiosError(err)
            ? (err.response?.data?.message as string) || 'That email is already registered'
            : 'That email is already registered',
        );
      } else if (status === 410) {
        setFormOpen(false);
        setError(GENERIC_CLOSED_ERROR);
      } else {
        setError(token ? GENERIC_LINK_ERROR : GENERIC_CLOSED_ERROR);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#070d1a] via-[#0B1F4A] to-[#132a5c] px-6 py-12">
      <meta name="referrer" content="no-referrer" />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-white/95 p-8 shadow-2xl">
        <div className="mb-6 flex justify-center">
          <InstitutionalLogo size="lg" variant="mark" />
        </div>
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#0B1F4A]/15 bg-[#F4F7FB] px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#0B1F4A]">
          <Shield size={12} /> First Super Admin
        </div>
        <h1 className="text-2xl font-bold text-navy">Create First Super Admin Account</h1>
        <p className="mt-2 text-sm text-navy/60">
          {APP_NAME}. Enter your own full name, email, and a password only you know. The first successful
          registration becomes the Super Admin. This option closes after that.
        </p>

        <form className="mt-7 space-y-4" onSubmit={(event) => void onSubmit(event)}>
          <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
            Full name
            <input
              className="mt-1.5 w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 text-sm"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              disabled={!formOpen}
            />
          </label>
          <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
            Gmail / email address
            <input
              className="mt-1.5 w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 text-sm"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={!formOpen}
              autoComplete="username"
              placeholder="Your email address"
            />
          </label>
          <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
            Create password
            <input
              className="mt-1.5 w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 text-sm"
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={!formOpen}
              autoComplete="new-password"
            />
          </label>
          <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
            Confirm password
            <input
              className="mt-1.5 w-full rounded-xl border border-navy/12 bg-light-grey px-3.5 py-2.5 text-sm"
              type="password"
              minLength={8}
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              required
              disabled={!formOpen}
              autoComplete="new-password"
            />
          </label>
          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          ) : null}
          <button
            type="submit"
            disabled={loading || !formOpen}
            className="w-full rounded-xl bg-gradient-to-r from-[#0B1F4A] to-[#1565C0] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {loading ? 'Creating account…' : 'Create Super Admin Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-navy/55">
          Already set up?{' '}
          <Link to="/auth/login" className="font-semibold text-violet hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
