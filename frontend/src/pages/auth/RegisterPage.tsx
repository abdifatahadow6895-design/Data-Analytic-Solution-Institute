import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import { useAuth } from '@/context/AuthContext';
import { roleHomePath } from '@/utils/roles';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (password !== passwordConfirm) {
      setError('Password confirmation does not match.');
      return;
    }
    setLoading(true);
    try {
      const user = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        password,
        passwordConfirm,
      });
      navigate(roleHomePath(user.role), { replace: true });
    } catch (err) {
      setError(
        isAxiosError(err)
          ? (err.response?.data?.message as string) || 'Registration could not be completed'
          : 'Registration could not be completed',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] px-4 py-10">
      <form onSubmit={(event) => void onSubmit(event)} className="mx-auto max-w-md rounded-2xl bg-white p-6 shadow-sm">
        <InstitutionalLogo size="md" variant="lockup" />
        <h1 className="mt-5 text-2xl font-bold text-[#0B1F4A]">Create a student account</h1>
        <p className="mt-2 text-sm text-[#0B1F4A]/70">
          Registration does not unlock a course. Access starts after a verified KSh 5,000 payment.
        </p>
        <label className="mt-4 block text-sm font-medium text-[#0B1F4A]">
          Full name
          <input required value={fullName} onChange={(event) => setFullName(event.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" />
        </label>
        <label className="mt-3 block text-sm font-medium text-[#0B1F4A]">
          Email
          <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" />
        </label>
        <label className="mt-3 block text-sm font-medium text-[#0B1F4A]">
          Phone
          <input required value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} placeholder="07XXXXXXXX" className="mt-1 w-full rounded-md border px-3 py-2" />
        </label>
        <label className="mt-3 block text-sm font-medium text-[#0B1F4A]">
          Password
          <input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" />
        </label>
        <label className="mt-3 block text-sm font-medium text-[#0B1F4A]">
          Confirm password
          <input required type="password" value={passwordConfirm} onChange={(event) => setPasswordConfirm(event.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" />
        </label>
        {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
        <button type="submit" disabled={loading} className="mt-4 w-full rounded-md bg-[#0B1F4A] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
          {loading ? 'Creating account…' : 'Create account'}
        </button>
        <p className="mt-4 text-sm text-[#0B1F4A]/70">
          Teaching at DASI? <Link className="font-semibold text-[#1565C0]" to="/register-teacher">Apply as a teacher</Link>
        </p>
        <p className="mt-2 text-sm text-[#0B1F4A]/70">
          Already registered? <Link className="font-semibold text-[#1565C0]" to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
