import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import api from '@/services/api';

export function TeacherRegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [teachingExperience, setTeachingExperience] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (password !== passwordConfirm) {
      setError('Password confirmation does not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/register-teacher', {
        fullName: fullName.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        qualifications: qualifications.trim(),
        teachingExperience: teachingExperience.trim(),
        specialization: specialization.trim(),
        password,
        passwordConfirm,
      });
      setMessage(res.data?.message || 'Application submitted. Super Admin must approve it before you can sign in.');
    } catch (err) {
      setError(
        isAxiosError(err)
          ? (err.response?.data?.message as string) || 'The application could not be submitted'
          : 'The application could not be submitted',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] px-4 py-10">
      <form onSubmit={(event) => void onSubmit(event)} className="mx-auto max-w-lg rounded-2xl bg-white p-6 shadow-sm">
        <InstitutionalLogo size="md" variant="lockup" />
        <h1 className="mt-5 text-2xl font-bold text-[#0B1F4A]">Teacher application</h1>
        <p className="mt-2 text-sm text-[#0B1F4A]/70">
          Submitting this form does not open the teacher portal. Super Admin reviews the application first.
        </p>
        {message ? <p className="mt-4 rounded-md bg-green-50 px-3 py-2 text-sm text-[#2E7D32]">{message}</p> : null}
        <label className="mt-4 block text-sm font-medium text-[#0B1F4A]">Full name<input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" /></label>
        <label className="mt-3 block text-sm font-medium text-[#0B1F4A]">Email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" /></label>
        <label className="mt-3 block text-sm font-medium text-[#0B1F4A]">Phone<input required value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="07XXXXXXXX" className="mt-1 w-full rounded-md border px-3 py-2" /></label>
        <label className="mt-3 block text-sm font-medium text-[#0B1F4A]">Qualifications<textarea required value={qualifications} onChange={(e) => setQualifications(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" /></label>
        <label className="mt-3 block text-sm font-medium text-[#0B1F4A]">Teaching experience<textarea required value={teachingExperience} onChange={(e) => setTeachingExperience(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" /></label>
        <label className="mt-3 block text-sm font-medium text-[#0B1F4A]">Specialization<input required value={specialization} onChange={(e) => setSpecialization(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" /></label>
        <label className="mt-3 block text-sm font-medium text-[#0B1F4A]">Password<input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" /></label>
        <label className="mt-3 block text-sm font-medium text-[#0B1F4A]">Confirm password<input required type="password" value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" /></label>
        {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
        <button type="submit" disabled={loading || Boolean(message)} className="mt-4 w-full rounded-md bg-[#0B1F4A] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
          {loading ? 'Submitting…' : 'Submit application'}
        </button>
        <p className="mt-4 text-sm"><Link className="font-semibold text-[#1565C0]" to="/login">Back to sign in</Link></p>
      </form>
    </div>
  );
}
