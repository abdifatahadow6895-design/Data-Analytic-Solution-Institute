import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import {
  completeTestPayment,
  failTestPayment,
  fetchMpesaStatus,
  fetchPublishedCourses,
  formatKes,
  initiatePayment,
  type CourseDto,
  type PaymentDto,
} from '@/services/billing';

export function PaymentsPage() {
  const [params] = useSearchParams();
  const [courses, setCourses] = useState<CourseDto[]>([]);
  const [courseId, setCourseId] = useState(params.get('courseId') ?? '');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingPayment, setPendingPayment] = useState<PaymentDto | null>(null);
  const [testMode, setTestMode] = useState(true);
  const [mpesaNotice, setMpesaNotice] = useState('');

  useEffect(() => {
    void (async () => {
      const [list, status] = await Promise.all([fetchPublishedCourses(), fetchMpesaStatus()]);
      setCourses(list);
      setTestMode(status.mode === 'test');
      setMpesaNotice(status.notice);
      setCourseId((current) => current || params.get('courseId') || list[0]?.id || '');
    })().catch((err) => {
      setMessage(
        isAxiosError(err)
          ? (err.response?.data?.message as string) || 'Failed to load payment form'
          : 'Failed to load payment form',
      );
    });
  }, [params]);

  const selected = useMemo(
    () => courses.find((c) => c.id === courseId),
    [courses, courseId],
  );

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!courseId) {
      setMessage('Select a course before paying.');
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const result = await initiatePayment(courseId, phone);
      setPendingPayment(result.payment);
      setMessage(result.mpesa.customerMessage);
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
        (result.notice as string) ||
          'Payment verified on the server. Subscription activated.',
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

  async function onTestFail() {
    if (!pendingPayment) return;
    setLoading(true);
    try {
      await failTestPayment(pendingPayment.id);
      setMessage('Payment marked failed. Course remains locked.');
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
        description="Select a course, pay the monthly subscription, and unlock materials only after verified success."
      />
      <DemoBanner>
        {mpesaNotice ||
          'M-Pesa integration status loading. Subscriptions never activate from browser-only success messages.'}
      </DemoBanner>

      <form
        onSubmit={(e) => void onSubmit(e)}
        className="max-w-lg rounded-xl border border-navy/8 bg-white p-6 shadow-sm"
      >
        <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
          Course
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-navy/15 bg-light-grey px-3 py-2.5 text-sm outline-none focus:border-royal"
            required
          >
            <option value="">Select a course</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </label>

        <p className="mt-4 text-sm text-navy/60">
          Amount:{' '}
          <strong className="text-navy">
            {selected ? formatKes(selected.monthlyPriceKes) : '—'} / month
          </strong>
        </p>
        <p className="mt-1 text-xs text-navy/45">
          Price is taken from the server course record — not from this browser form.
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
          disabled={loading}
          className="mt-6 w-full rounded-md bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy/90 disabled:opacity-60"
        >
          {loading ? 'Processing…' : 'Initiate M-Pesa payment'}
        </button>
      </form>

      {pendingPayment && pendingPayment.status === 'pending' && testMode ? (
        <div className="mt-6 max-w-lg rounded-xl border border-amber-300 bg-amber-50 p-5">
          <p className="text-sm font-semibold text-amber-900">TEST mode controls</p>
          <p className="mt-1 text-xs text-amber-800">
            Pending payment `{pendingPayment.id}`. Simulate a verified Safaricom callback on the
            server. This does not invent success in the browser alone.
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
          Payment verified.{" "}
          <Link to="/student/courses" className="font-semibold underline">
            Open My Courses
          </Link>
        </p>
      ) : null}
    </div>
  );
}
