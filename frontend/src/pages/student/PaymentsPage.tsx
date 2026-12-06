import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import {
  completeTestPayment,
  formatKes,
  failTestPayment,
  fetchMpesaStatus,
  fetchPublishedCourses,
  initiatePayment,
  submitPaymentReference,
  type CourseDto,
  type PaymentDto,
} from '@/services/billing';

export function PaymentsPage() {
  const [params] = useSearchParams();
  const [courses, setCourses] = useState<CourseDto[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [phone, setPhone] = useState('');
  const [recipient, setRecipient] = useState<string | null>(null);
  const [recipientConfigured, setRecipientConfigured] = useState(false);
  const [packagePriceKes, setPackagePriceKes] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingPayment, setPendingPayment] = useState<PaymentDto | null>(null);
  const [serverTestMode, setServerTestMode] = useState(false);
  const [mpesaNotice, setMpesaNotice] = useState('');
  const [transactionReference, setTransactionReference] = useState('');
  const [manualStep, setManualStep] = useState(false);

  useEffect(() => {
    void (async () => {
      const [list, status] = await Promise.all([fetchPublishedCourses(), fetchMpesaStatus()]);
      setCourses(list);
      setServerTestMode(Boolean(status.testMode));
      setMpesaNotice(status.notice);
      setRecipient(status.manualRecipient ?? null);
      setRecipientConfigured(Boolean(status.recipientConfigured));
      setPackagePriceKes(status.packagePriceKes ?? null);
      const preset = params.get('courseId');
      if (preset && list.some((c) => c.id === preset)) {
        setSelectedIds([preset]);
      }
    })().catch((err) => {
      setMessage(
        isAxiosError(err)
          ? (err.response?.data?.message as string) || 'Failed to load payment form'
          : 'Failed to load payment form',
      );
    });
  }, [params]);

  const totalKes = selectedIds.length > 0 ? packagePriceKes ?? 0 : 0;

  function toggleCourse(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!recipientConfigured) {
      setMessage('Payment instructions are awaiting configuration. No M-Pesa recipient is shown yet.');
      return;
    }
    if (selectedIds.length === 0) {
      setMessage('Select at least one course.');
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const result = await initiatePayment(selectedIds, phone);
      setPendingPayment(result.payment);
      setMessage(result.mpesa.customerMessage);
      setManualStep(result.mpesa.mode === 'manual' && !result.mpesa.testMode);
    } catch (err) {
      setMessage(
        isAxiosError(err)
          ? (err.response?.data?.message as string) || 'Unable to initiate payment'
          : 'Unable to initiate payment',
      );
    } finally {
      setLoading(false);
    }
  }

  async function onTestSuccess() {
    if (!pendingPayment) return;
    setLoading(true);
    try {
      const result = await completeTestPayment(pendingPayment.id);
      setMessage(
        (result.notice as string) || 'Payment verified on the server. Course access activated.',
      );
      setPendingPayment({ ...pendingPayment, status: 'success' });
    } catch (err) {
      setMessage(
        isAxiosError(err)
          ? (err.response?.data?.message as string) || 'Test completion failed'
          : 'Test completion failed',
      );
    } finally {
      setLoading(false);
    }
  }

  async function onSubmitReference(event: FormEvent) {
    event.preventDefault();
    if (!pendingPayment) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await submitPaymentReference({
        paymentId: pendingPayment.id,
        transactionReference: transactionReference.trim(),
        phoneNumber: phone.trim(),
      });
      setMessage(res.message);
      setManualStep(false);
    } catch (err) {
      setMessage(
        isAxiosError(err)
          ? (err.response?.data?.message as string) || 'Could not save reference'
          : 'Could not save reference',
      );
    } finally {
      setLoading(false);
    }
  }

  async function onTestFail() {
    if (!pendingPayment) return;
    setLoading(true);
    try {
      await failTestPayment(pendingPayment.id);
      setMessage('Payment marked failed. Courses remain locked.');
      setPendingPayment({ ...pendingPayment, status: 'failed' });
    } catch (err) {
      setMessage(
        isAxiosError(err)
          ? (err.response?.data?.message as string) || 'Unable to mark payment failed'
          : 'Unable to mark payment failed',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Pay with M-Pesa"
        description="Select the courses to study. The monthly package price stays the same for one course or all six, and access stays locked until verification."
      />
      <DemoBanner>
        {recipientConfigured
          ? mpesaNotice || `Send Money to ${recipient}. Submit the transaction reference for verification.`
          : 'Payment instructions are awaiting configuration. No recipient number is available yet.'}
      </DemoBanner>

      <form
        onSubmit={(e) => void onSubmit(e)}
        className="max-w-lg rounded-xl border border-navy/8 bg-white p-6 shadow-sm"
      >
        <fieldset>
          <legend className="text-xs font-semibold uppercase tracking-wide text-navy/50">
            Course(s)
          </legend>
          <ul className="mt-2 space-y-2">
            {courses.map((course) => (
              <li key={course.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-navy/10 px-3 py-2">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(course.id)}
                    onChange={() => toggleCourse(course.id)}
                    className="h-4 w-4 accent-royal"
                  />
                  <span className="flex-1 text-sm font-medium text-navy">{course.title}</span>
                  <span className="text-xs text-navy/55">Included in the monthly package</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>

        <p className="mt-4 text-sm text-navy/60">
          Total: <strong className="text-navy">{formatKes(totalKes || 0)}</strong>
        </p>
        <p className="mt-1 text-xs text-navy/45">
          Amount is calculated on the server from the course catalogue — not from this form.
        </p>

        <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-navy/50">
          M-Pesa phone number
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="07XXXXXXXX"
            className="mt-1.5 w-full rounded-md border border-navy/15 bg-light-grey px-3 py-2.5 text-sm outline-none focus:border-royal"
            required
          />
        </label>

        {message ? <p className="mt-4 text-sm text-amber-900">{message}</p> : null}

        <button
          type="submit"
          disabled={loading || selectedIds.length === 0}
          className="mt-6 w-full rounded-md bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy/90 disabled:opacity-60"
        >
          {loading ? 'Processing…' : 'Continue to payment'}
        </button>
      </form>

      {pendingPayment && pendingPayment.status === 'pending' && manualStep ? (
        <form
          onSubmit={(e) => void onSubmitReference(e)}
          className="mt-6 max-w-lg rounded-xl border border-navy/10 bg-white p-5 shadow-sm"
        >
          <p className="text-sm font-semibold text-navy">M-Pesa Send Money</p>
          <p className="mt-1 text-sm text-navy/60">
            Send <strong>{formatKes(pendingPayment.amount)}</strong> to{' '}
            <strong>{recipient}</strong>, then enter your M-Pesa confirmation code.
          </p>
          <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-navy/50">
            Transaction reference
            <input
              required
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
              placeholder="e.g. QHK7X9ABCD"
              className="mt-1.5 w-full rounded-md border border-navy/15 bg-light-grey px-3 py-2.5 text-sm outline-none focus:border-royal"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="mt-4 w-full rounded-md bg-royal px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {loading ? 'Saving…' : 'Submit reference for verification'}
          </button>
        </form>
      ) : null}

      {pendingPayment && pendingPayment.status === 'pending' && serverTestMode ? (
        <div className="mt-6 max-w-lg rounded-xl border border-amber-300 bg-amber-50 p-5">
          <p className="text-sm font-semibold text-amber-900">TEST mode controls</p>
          <p className="mt-1 text-xs text-amber-800">
            Pending payment `{pendingPayment.id}`. Simulate verified callback on the server.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => void onTestSuccess()}
              className="rounded-md bg-teal px-3 py-2 text-xs font-semibold text-white"
            >
              Simulate verified success
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void onTestFail()}
              className="rounded-md border border-red-300 px-3 py-2 text-xs font-semibold text-red-700"
            >
              Simulate failure
            </button>
          </div>
        </div>
      ) : null}

      {pendingPayment?.status === 'success' ? (
        <p className="mt-6 text-sm text-teal">
          Payment verified.{' '}
          <Link to="/student/courses" className="font-semibold underline">
            Open My Courses
          </Link>
        </p>
      ) : null}
    </div>
  );
}