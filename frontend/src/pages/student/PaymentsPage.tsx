import { useState, type FormEvent } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { DEMO_COURSES, formatKes } from '@/data/demoCourses';

export function PaymentsPage() {
  const [courseSlug, setCourseSlug] = useState(DEMO_COURSES[0]?.slug ?? '');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const selected = DEMO_COURSES.find((c) => c.slug === courseSlug);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!/^2547\d{8}$/.test(phone) && !/^07\d{8}$/.test(phone)) {
      setMessage('Enter a valid Kenyan mobile number (07XXXXXXXX or 2547XXXXXXXX).');
      return;
    }
    setMessage(
      'Demonstration only: STK push was not sent. M-Pesa credentials and callbacks are not configured in this build.',
    );
  }

  return (
    <div>
      <PageHeader
        title="Pay with M-Pesa"
        description="Initiate a monthly course subscription payment."
      />
      <DemoBanner>
        This form validates input and explains the payment flow. It does not charge a real phone
        number or create a successful transaction.
      </DemoBanner>

      <form
        onSubmit={onSubmit}
        className="max-w-lg rounded-xl border border-navy/8 bg-white p-6 shadow-sm"
      >
        <label className="block text-xs font-semibold uppercase tracking-wide text-navy/50">
          Course
          <select
            value={courseSlug}
            onChange={(e) => setCourseSlug(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-navy/15 bg-light-grey px-3 py-2.5 text-sm outline-none focus:border-royal"
          >
            {DEMO_COURSES.map((course) => (
              <option key={course.slug} value={course.slug}>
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

        {message ? <p className="mt-4 text-sm text-amber-800">{message}</p> : null}

        <button
          type="submit"
          className="mt-6 w-full rounded-md bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy/90"
        >
          Request STK push (demo)
        </button>
      </form>
    </div>
  );
}
