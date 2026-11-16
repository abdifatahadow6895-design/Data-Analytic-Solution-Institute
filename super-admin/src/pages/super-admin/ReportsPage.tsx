import { useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { DEMO_COURSES } from '@/data/demoCourses';
import { DEMO_PAYMENTS, DEMO_STUDENTS, DEMO_SUBSCRIPTIONS, DEMO_TEACHERS } from '@/data/demoPlatform';

const ranges = ['Last 7 days', 'Last 30 days', 'This quarter'] as const;

export function ReportsPage() {
  const [range, setRange] = useState<(typeof ranges)[number]>('Last 30 days');

  const successPayments = DEMO_PAYMENTS.filter((p) => p.status === 'success').length;
  const activeSubs = DEMO_SUBSCRIPTIONS.filter((s) => s.status === 'active').length;

  return (
    <div>
      <PageHeader
        title="Reports and analytics"
        description="Cross-platform operational and financial analytics."
        actions={
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as typeof range)}
            className="rounded-md border border-navy/15 bg-white px-3 py-2 text-sm"
          >
            {ranges.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        }
      />
      <DemoBanner>
        Charts and totals use demonstration catalogue counts for {range}. Export is not wired.
      </DemoBanner>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Teachers', value: DEMO_TEACHERS.length },
          { label: 'Students', value: DEMO_STUDENTS.length },
          { label: 'Courses', value: DEMO_COURSES.length },
          { label: 'Successful payments (demo)', value: successPayments },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-navy/8 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-navy/45">{item.label}</p>
            <p className="mt-2 text-3xl font-semibold text-navy">{item.value}</p>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-xl border border-navy/8 bg-white p-5">
        <h2 className="text-sm font-semibold text-navy">Subscription snapshot</h2>
        <p className="mt-2 text-sm text-navy/55">
          Active demonstration subscriptions: <strong className="text-navy">{activeSubs}</strong> of{' '}
          {DEMO_SUBSCRIPTIONS.length} sample records.
        </p>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-light-grey">
          <div
            className="h-full rounded-full bg-royal"
            style={{
              width: `${DEMO_SUBSCRIPTIONS.length ? (activeSubs / DEMO_SUBSCRIPTIONS.length) * 100 : 0}%`,
            }}
          />
        </div>
        <button
          type="button"
          className="mt-5 rounded-md border border-navy/15 px-4 py-2 text-xs font-semibold text-navy"
          onClick={() => window.alert('Demonstration only: report export is not configured.')}
        >
          Export report (demo)
        </button>
      </section>
    </div>
  );
}
