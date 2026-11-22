import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { CheckCircle2, Copy, CreditCard, Shield } from 'lucide-react';
import { isAxiosError } from 'axios';
import { useAuth } from '@/context/AuthContext';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import { APP_NAME } from '@/utils/constants';
import api from '@/services/api';
import { fetchPublishedCourses, formatKes, type CourseDto } from '@/services/billing';

type Step = 'details' | 'reference' | 'done';

export function RegisterAndPayPage() {
  const { isAuthenticated } = useAuth();
  const [courses, setCourses] = useState<CourseDto[]>([]);
  const [step, setStep] = useState<Step>('details');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [courseId, setCourseId] = useState('');
  const [paymentId, setPaymentId] = useState('');
  const [transactionReference, setTransactionReference] = useState('');
  const [recipient, setRecipient] = useState('0715238217');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const [list, status] = await Promise.all([
        fetchPublishedCourses(),
        api.get('/payments/mpesa/status'),
      ]);
      setCourses(list);
      setRecipient(status.data?.data?.manualRecipient || '0715238217');
      if (list[0]) setCourseId(list[0].id);
    })().catch(() => setError('Unable to load courses. Please refresh.'));
  }, []);

  const selected = useMemo(() => courses.find((c) => c.id === courseId), [courses, courseId]);

  if (isAuthenticated) {
    return <Navigate to="/student" replace />;
  }

  async function onContinue(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post('/payments/register-and-pay', {
        fullName: fullName.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        password,
        courseId,
        paymentMethod: 'mpesa',
      });
      setPaymentId(res.data.data.payment.id);
      setMessage(res.data.data.nextStep);
      setStep('reference');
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

  async function onSubmitReference(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post('/payments/submit-reference', {
        paymentId,
        transactionReference: transactionReference.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
      });
      setMessage(res.data.message);
      setStep('done');
    } catch (err) {
      setError(
        isAxiosError(err)
          ? (err.response?.data?.message as string) || 'Could not save transaction reference'
          : 'Could not save transaction reference',
      );
    } finally {
      setLoading(false);
    }
  }

  async function copyRecipient() {
    try {
      await navigator.clipboard.writeText(recipient);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#e8eef8] via-white to-[#e6f4ea] px-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-16 top-10 h-72 w-72 rounded-full bg-[#1565C0]/15 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 bottom-0 h-80 w-80 rounded-full bg-[#F5C518]/25 blur-3xl"
      />

      <div className="relative z-10 mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="rounded-3xl border border-[#0B1F4A]/10 bg-white/90 p-7 shadow-xl shadow-[#0B1F4A]/10 backdrop-blur">
          <InstitutionalLogo size="md" variant="lockup" />
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#0B1F4A]">
            Register and Pay for Your Course
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#0B1F4A]/65">
            {APP_NAME} — create your student account, select a course, and pay with M-Pesa. Course
            access unlocks only after verified payment.
          </p>

          {step === 'details' ? (
            <form className="mt-6 space-y-4" onSubmit={(e) => void onContinue(e)}>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#0B1F4A]/55">
                Full name
                <input
                  required
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#0B1F4A]/15 bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#0B1F4A] outline-none focus:border-[#1565C0]"
                />
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#0B1F4A]/55">
                Email address
                <input
                  required
                  type="email"
                  placeholder="you@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#0B1F4A]/15 bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#0B1F4A] outline-none focus:border-[#1565C0]"
                />
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#0B1F4A]/55">
                Phone number
                <input
                  required
                  placeholder="07XXXXXXXX"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#0B1F4A]/15 bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#0B1F4A] outline-none focus:border-[#1565C0]"
                />
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#0B1F4A]/55">
                Password
                <input
                  required
                  type="password"
                  minLength={8}
                  placeholder="Create a secure password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#0B1F4A]/15 bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#0B1F4A] outline-none focus:border-[#1565C0]"
                />
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#0B1F4A]/55">
                Course
                <select
                  required
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#0B1F4A]/15 bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#0B1F4A] outline-none focus:border-[#1565C0]"
                >
                  <option value="">Select the course you want to study</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} — {formatKes(c.monthlyPriceKes)}/mo
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#0B1F4A]/55">
                Payment method
                <input
                  readOnly
                  value="M-Pesa"
                  className="mt-1.5 w-full rounded-xl border border-[#0B1F4A]/15 bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#0B1F4A]"
                />
              </label>

              <div className="rounded-2xl border border-[#1565C0]/20 bg-[#1565C0]/5 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#1565C0]">
                  Selected course price
                </p>
                <p className="mt-1 text-2xl font-bold text-[#0B1F4A]">
                  {selected ? formatKes(selected.monthlyPriceKes) : '—'}
                  <span className="ml-1 text-sm font-medium text-[#0B1F4A]/55">/ month</span>
                </p>
              </div>

              {error ? (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={loading || !courseId}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B1F4A] to-[#1565C0] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                <CreditCard size={16} />
                {loading ? 'Saving…' : 'Continue'}
              </button>
            </form>
          ) : null}

          {step === 'reference' ? (
            <form className="mt-6 space-y-4" onSubmit={(e) => void onSubmitReference(e)}>
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Manual verification: your payment is <strong>pending</strong>. Submitting a reference
                does not unlock the course until an administrator verifies it.
              </p>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#0B1F4A]/55">
                M-Pesa transaction reference
                <input
                  required
                  placeholder="e.g. QH7X2ABCDE"
                  value={transactionReference}
                  onChange={(e) => setTransactionReference(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#0B1F4A]/15 bg-[#F4F7FB] px-3.5 py-2.5 text-sm text-[#0B1F4A] outline-none focus:border-[#1565C0]"
                />
              </label>
              {error ? (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#2E7D32] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {loading ? 'Submitting…' : 'Submit transaction reference'}
              </button>
            </form>
          ) : null}

          {step === 'done' ? (
            <div className="mt-6 rounded-2xl border border-[#2E7D32]/25 bg-[#2E7D32]/5 p-5">
              <div className="flex items-center gap-2 text-[#2E7D32]">
                <CheckCircle2 size={20} />
                <p className="font-semibold">Reference submitted</p>
              </div>
              <p className="mt-2 text-sm text-[#0B1F4A]/70">{message}</p>
              <Link
                to="/login"
                className="mt-4 inline-flex rounded-xl bg-[#0B1F4A] px-4 py-2.5 text-sm font-semibold text-white"
              >
                Continue to student login
              </Link>
            </div>
          ) : null}

          <p className="mt-6 text-center text-sm text-[#0B1F4A]/55">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#1565C0] hover:underline">
              Student login
            </Link>
          </p>
        </section>

        <aside className="rounded-3xl border border-[#0B1F4A]/10 bg-[#0B1F4A] p-7 text-white shadow-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#F5C518]">
            <Shield size={12} /> Pay using M-Pesa
          </div>
          <h2 className="mt-4 text-2xl font-bold">Payment instructions</h2>
          <ol className="mt-5 space-y-3 text-sm leading-relaxed text-white/80">
            <li>1. Open M-Pesa on your phone.</li>
            <li>2. Select Send Money.</li>
            <li>3. Enter the payment recipient number below.</li>
            <li>4. Enter the amount displayed for your selected course.</li>
            <li>5. Complete the payment.</li>
          </ol>

          <div className="mt-6 rounded-2xl border border-white/15 bg-white/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/55">
              Recipient number
            </p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-2xl font-bold tracking-wide text-[#F5C518]">{recipient}</p>
              <button
                type="button"
                onClick={() => void copyRecipient()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
              >
                <Copy size={14} />
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <p className="mt-5 text-sm text-white/65">
            Amount to send:{' '}
            <strong className="text-white">
              {selected ? formatKes(selected.monthlyPriceKes) : 'Select a course'}
            </strong>
          </p>
          <p className="mt-4 rounded-xl border border-amber-300/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-100">
            Clicking Continue does not mark payment as successful. Access unlocks only after
            administrator verification of your M-Pesa transaction reference.
          </p>
        </aside>
      </div>
    </div>
  );
}
