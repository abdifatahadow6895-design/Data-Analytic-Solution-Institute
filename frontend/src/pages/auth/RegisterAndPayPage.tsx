import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { CheckCircle2, Copy, CreditCard, Shield } from 'lucide-react';
import { isAxiosError } from 'axios';
import { useAuth } from '@/context/AuthContext';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import { SiteStatusBanner } from '@/components/layout/SiteStatusBanner';
import { APP_NAME } from '@/utils/constants';
import api from '@/services/api';
import {
  fetchPublishedCourses,
  formatKes,
  type CourseDto,
} from '@/services/billing';

type Step = 'details' | 'reference' | 'done';

const OFFICIAL_PACKAGE_KES = 5000;
const OFFICIAL_RECIPIENT = '+254715238217';

export function RegisterAndPayPage() {
  const { isAuthenticated } = useAuth();
  const [courses, setCourses] = useState<CourseDto[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [step, setStep] = useState<Step>('details');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [paymentId, setPaymentId] = useState('');
  const [transactionReference, setTransactionReference] = useState('');
  const [recipient, setRecipient] = useState<string | null>(null);
  const [recipientConfigured, setRecipientConfigured] = useState(false);
  const [packagePriceKes, setPackagePriceKes] = useState<number>(OFFICIAL_PACKAGE_KES);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [registrationNotice, setRegistrationNotice] = useState<string | null>(null);

  const [catalogueStatus, setCatalogueStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');

  useEffect(() => {
    void (async () => {
      let coursesResult: CourseDto[] | null = null;
      try {
        coursesResult = await fetchPublishedCourses();
      } catch (err) {
        const status = isAxiosError(err) ? err.response?.status : undefined;
        const apiMessage = isAxiosError(err)
          ? (err.response?.data?.message as string | undefined)
          : undefined;
        const network = isAxiosError(err) && !err.response;
        setCatalogueStatus('error');
        setCourses([]);
        setError(
          network
            ? 'Could not reach the course API. Check the site connection and try again.'
            : apiMessage ||
              (status
                ? `The course API returned HTTP ${status}. Courses could not be loaded.`
                : 'The course API failed. Courses could not be loaded.'),
        );
      }

      if (coursesResult) {
        setCourses(coursesResult);
        if (coursesResult.length === 0) {
          setCatalogueStatus('empty');
          setError(
            'The course API responded, but no published courses are available yet. The institution needs to publish the official catalogue.',
          );
        } else {
          setCatalogueStatus('ready');
          setError(null);
        }
      }

      const statusResult = await api.get('/payments/mpesa/status').catch(() => null);
      const siteResult = await api.get('/site/status').catch(() => null);

      const statusData = statusResult?.data?.data as
        | { manualRecipient?: string | null; recipientConfigured?: boolean; packagePriceKes?: number }
        | undefined;
      const packagePrice =
        typeof statusData?.packagePriceKes === 'number' && statusData.packagePriceKes >= 1
          ? statusData.packagePriceKes
          : OFFICIAL_PACKAGE_KES;
      setPackagePriceKes(packagePrice);
      const recipientNumber = statusData?.manualRecipient?.trim() || OFFICIAL_RECIPIENT;
      setRecipient(recipientNumber);
      setRecipientConfigured(Boolean(statusData?.recipientConfigured) || Boolean(recipientNumber));

      const siteData = siteResult?.data?.data as
        | { registrationOpen?: boolean; notice?: string | null }
        | undefined;
      if (siteData && siteData.registrationOpen === false) {
        setRegistrationNotice(
          siteData.notice || 'Public registration is closed. Existing students can still sign in.',
        );
      }
    })();
  }, []);

  const selectedCourses = useMemo(
    () => courses.filter((c) => selectedIds.includes(c.id)),
    [courses, selectedIds],
  );

  const totalKes = selectedIds.length > 0 ? packagePriceKes : 0;

  if (isAuthenticated) {
    return <Navigate to="/student" replace />;
  }

  function toggleCourse(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function onContinue(e: FormEvent) {
    e.preventDefault();
    if (registrationNotice) {
      setError(registrationNotice);
      return;
    }
    if (!recipientConfigured) {
      setError('Payment instructions are awaiting configuration. Registration payment cannot be submitted yet.');
      return;
    }
    if (selectedIds.length === 0) {
      setError('Select at least one course.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await api.post('/payments/register-and-pay', {
        fullName: fullName.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        password,
        courseIds: selectedIds,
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
      if (!recipient) return;
      await navigator.clipboard.writeText(recipient);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#e8eef8] via-white to-[#e6f4ea]">
      <SiteStatusBanner />
      <div className="px-4 py-10">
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
            {APP_NAME} — one monthly package of KSh 5,000 for the courses you select. Access stays
            locked until Super Admin verifies the M-Pesa reference.
          </p>
          {registrationNotice ? (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              {registrationNotice}
            </p>
          ) : null}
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

              <fieldset className="rounded-2xl border border-[#0B1F4A]/12 bg-[#F4F7FB]/60 p-4">
                <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-[#0B1F4A]/55">
                  Select course(s)
                </legend>
                <ul className="mt-2 space-y-2">
                  {catalogueStatus === 'loading' ? (
                    <li className="text-sm text-[#0B1F4A]/55">Loading courses…</li>
                  ) : null}
                  {courses.map((c) => (
                    <li key={c.id}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#0B1F4A]/10 bg-white px-3 py-2.5 hover:border-[#1565C0]/25">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(c.id)}
                          onChange={() => toggleCourse(c.id)}
                          className="mt-1 h-5 w-5 shrink-0 rounded border-[#0B1F4A]/40 accent-[#1565C0]"
                        />
                        <span className="flex-1">
                          <span className="block text-sm font-semibold text-[#0B1F4A]">{c.title}</span>
                          <span className="block text-xs text-[#0B1F4A]/55">
                            {c.level} · {c.duration || 'Monthly access'}
                          </span>
                          {c.description ? (
                            <span className="mt-1 block text-xs leading-relaxed text-[#0B1F4A]/60">
                              {c.description}
                            </span>
                          ) : null}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>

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
                  Order summary
                </p>
                {selectedCourses.length > 0 ? (
                  <ul className="mt-2 space-y-1 text-sm text-[#0B1F4A]/75">
                    {selectedCourses.map((c) => (
                      <li key={c.id} className="flex justify-between gap-2">
                        <span>{c.title}</span>
                        <span className="font-medium">Included</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-[#0B1F4A]/50">No courses selected yet.</p>
                )}
                <p className="mt-3 text-2xl font-bold text-[#0B1F4A]">
                  {formatKes(selectedIds.length > 0 ? packagePriceKes : 0)}
                  <span className="ml-1 text-sm font-medium text-[#0B1F4A]/55">per month</span>
                </p>
                <p className="mt-1 text-xs text-[#0B1F4A]/55">
                  Official package {formatKes(packagePriceKes)} per student per month, whether you
                  select one course or all six.
                </p>
              </div>

              {error ? (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={
                  loading ||
                  selectedIds.length === 0 ||
                  Boolean(registrationNotice) ||
                  catalogueStatus !== 'ready'
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F4A] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                <CreditCard size={16} />
                {loading ? 'Saving…' : 'Continue'}
              </button>
            </form>
          ) : null}

          {step === 'reference' ? (
            <form className="mt-6 space-y-4" onSubmit={(e) => void onSubmitReference(e)}>
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Manual verification: your payment of <strong>{formatKes(totalKes)}</strong> is{' '}
                <strong>pending</strong>. Submitting a reference does not unlock courses until Super
                Admin verifies it.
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
            <li>4. Enter the monthly package total. It does not increase when you select more courses.</li>
            <li>5. Complete the payment.</li>
          </ol>

          <div className="mt-6 rounded-2xl border border-white/15 bg-white/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/55">
              Recipient number
            </p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-2xl font-bold tracking-wide text-[#F5C518]">
                {recipientConfigured && recipient ? recipient : 'Not configured'}
              </p>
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
              {totalKes > 0 ? formatKes(totalKes) : 'Select course(s)'}
            </strong>
          </p>
          <p className="mt-4 rounded-xl border border-amber-300/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-100">
            Clicking Continue does not mark payment as successful. Access unlocks only after Super
            Admin verification of your M-Pesa transaction reference.
          </p>
        </aside>
      </div>
      </div>
    </div>
  );
}