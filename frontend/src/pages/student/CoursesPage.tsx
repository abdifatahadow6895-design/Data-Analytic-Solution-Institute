import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import {
  fetchStudentBillingDashboard,
  formatKes,
  type StudentBillingDashboard,
} from '@/services/billing';

export function CoursesPage() {
  const [data, setData] = useState<StudentBillingDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setData(await fetchStudentBillingDashboard());
      } catch (err) {
        setError(
          isAxiosError(err)
            ? (err.response?.data?.message as string) || 'Failed to load courses'
            : 'Failed to load courses',
        );
      }
    })();
  }, []);

  const paid = data?.courses.filter((c) => c.access.allowed) ?? [];
  const awaiting = data?.courses.filter((c) => !c.access.allowed) ?? [];

  return (
    <div>
      <PageHeader
        title="My Courses"
        description="Paid courses unlock lessons and materials. Unpaid courses stay locked until M-Pesa payment succeeds."
        actions={
          <Link
            to="/student/catalog"
            className="rounded-md bg-gold px-3 py-2 text-xs font-semibold text-navy"
          >
            Browse catalogue
          </Link>
        }
      />
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}

      <h2 className="text-sm font-semibold uppercase tracking-wide text-navy/60">
        Paid / active access ({paid.length})
      </h2>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {paid.map(({ course, access }) => (
          <article key={course.id} className="rounded-2xl border border-teal/20 bg-white p-5 shadow-sm">
            <Badge variant="teal">Active access</Badge>
            <h3 className="mt-3 text-lg font-semibold text-navy">{course.title}</h3>
            <p className="mt-2 text-sm text-navy/60">{course.description}</p>
            {access.expiresAt ? (
              <p className="mt-2 text-xs text-navy/50">
                Expires {new Date(access.expiresAt).toLocaleDateString()}
              </p>
            ) : null}
            <Link
              to={`/student/lessons?courseId=${course.id}`}
              className="mt-4 inline-block text-sm font-semibold text-royal hover:underline"
            >
              Open lessons →
            </Link>
          </article>
        ))}
        {paid.length === 0 ? (
          <p className="rounded-xl border border-dashed border-navy/15 px-4 py-6 text-sm text-navy/50 md:col-span-2">
            No paid courses yet. Choose a course and complete M-Pesa payment to unlock materials.
          </p>
        ) : null}
      </div>

      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-navy/60">
        Awaiting payment ({awaiting.length})
      </h2>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {awaiting.map(({ course, access }) => (
          <article key={course.id} className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
            <Badge variant="warning">Payment required</Badge>
            <h3 className="mt-3 text-lg font-semibold text-navy">{course.title}</h3>
            <p className="mt-2 text-sm text-navy/60">{course.description}</p>
            <p className="mt-2 text-sm font-semibold text-navy">
              {formatKes(course.monthlyPriceKes)} / month
            </p>
            <p className="mt-2 text-xs text-amber-800">{access.reason}</p>
            <Link
              to={`/student/payments?courseId=${course.id}`}
              className="mt-4 inline-flex rounded-md bg-gradient-to-r from-violet to-royal px-3 py-2 text-xs font-semibold text-white"
            >
              Pay to unlock
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
