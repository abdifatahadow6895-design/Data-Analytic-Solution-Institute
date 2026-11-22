import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import {
  BookOpen,
  CreditCard,
  Lock,
  Video,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import {
  fetchLiveSessions,
  formatSessionWindow,
  type LiveSessionDto,
} from '@/services/liveSessions';
import {
  fetchStudentBillingDashboard,
  formatKes,
  type StudentBillingDashboard,
} from '@/services/billing';

export function StudentOverviewPage() {
  const { session } = useAuth();
  const [dash, setDash] = useState<StudentBillingDashboard | null>(null);
  const [sessions, setSessions] = useState<LiveSessionDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [billing, live] = await Promise.all([
          fetchStudentBillingDashboard(),
          fetchLiveSessions().catch(() => [] as LiveSessionDto[]),
        ]);
        setDash(billing);
        setSessions(live.filter((s) => s.phase === 'upcoming' || s.phase === 'live').slice(0, 3));
      } catch (err) {
        setError(
          isAxiosError(err)
            ? (err.response?.data?.message as string) || 'Failed to load dashboard'
            : 'Failed to load dashboard',
        );
      }
    })();
  }, []);

  const paid = dash?.courses.filter((c) => c.access.allowed) ?? [];
  const locked = dash?.courses.filter((c) => !c.access.allowed) ?? [];
  const activeSubs = dash?.activeSubscriptions ?? [];
  const pending = dash?.pendingPayments ?? [];

  return (
    <div>
      <PageHeader
        title={`Welcome, ${session?.user.fullName?.split(' ')[0] ?? 'Student'}`}
        description="Your courses, subscriptions and payment status — access unlocks only for verified active subscriptions."
      />
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}

      <div className="mb-6 rounded-2xl border border-navy/8 bg-gradient-to-r from-[#0B1F4A] via-[#1565C0] to-[#2E7D32] p-6 text-white shadow-lg">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Student profile</p>
        <h2 className="mt-2 text-2xl font-bold">{session?.user.fullName}</h2>
        <p className="mt-1 text-sm text-white/75">{session?.user.email}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge variant="teal">{paid.length} active courses</Badge>
          <span className="rounded-md bg-white/15 px-2 py-0.5 text-xs font-semibold">
            {activeSubs.length} active subscriptions
          </span>
          <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-xs font-semibold text-amber-100">
            {pending.length} pending payments
          </span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Link
          to="/student/courses"
          className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm transition hover:-translate-y-0.5"
        >
          <BookOpen className="text-violet" size={20} />
          <p className="mt-3 text-sm font-semibold text-navy">My Courses</p>
          <p className="mt-1 text-xs text-navy/55">{paid.length} unlocked · {locked.length} locked</p>
        </Link>
        <Link
          to="/student/subscription"
          className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm transition hover:-translate-y-0.5"
        >
          <CreditCard className="text-royal" size={20} />
          <p className="mt-3 text-sm font-semibold text-navy">Subscriptions</p>
          <p className="mt-1 text-xs text-navy/55">
            {activeSubs[0]
              ? `Next expiry ${new Date(activeSubs[0].expiresAt).toLocaleDateString()}`
              : 'No active subscription'}
          </p>
        </Link>
        <Link
          to="/student/live-sessions"
          className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm transition hover:-translate-y-0.5"
        >
          <Video className="text-teal" size={20} />
          <p className="mt-3 text-sm font-semibold text-navy">Live Sessions</p>
          <p className="mt-1 text-xs text-navy/55">{sessions.length} upcoming / live</p>
        </Link>
      </div>

      <section className="mt-8">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-navy/60">
          Enrolled / paid courses
        </h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {paid.map(({ course, access }) => (
            <article key={course.id} className="rounded-xl border border-teal/20 bg-white p-4">
              <Badge variant="teal">Active</Badge>
              <p className="mt-2 font-semibold text-navy">{course.title}</p>
              <p className="mt-1 text-xs text-navy/55">
                Expires {access.expiresAt ? new Date(access.expiresAt).toLocaleDateString() : '—'}
              </p>
              <Link
                to={`/student/lessons?courseId=${course.id}`}
                className="mt-3 inline-block text-xs font-semibold text-royal"
              >
                Continue learning →
              </Link>
            </article>
          ))}
          {paid.length === 0 ? (
            <p className="rounded-xl border border-dashed border-navy/15 px-4 py-6 text-sm text-navy/50 md:col-span-2">
              No paid courses yet. Register and pay, or open Available Courses.
            </p>
          ) : null}
        </div>
      </section>

      <section className="mt-8">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-navy/60">
          Locked courses (payment required)
        </h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {locked.slice(0, 4).map(({ course, access }) => (
            <article key={course.id} className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
              <div className="flex items-center gap-2 text-amber-800">
                <Lock size={14} />
                <Badge variant="warning">Locked</Badge>
              </div>
              <p className="mt-2 font-semibold text-navy">{course.title}</p>
              <p className="mt-1 text-sm font-semibold text-navy">
                {formatKes(course.monthlyPriceKes)} / mo
              </p>
              <p className="mt-1 text-xs text-amber-800">{access.reason}</p>
              <Link
                to={`/student/payments?courseId=${course.id}`}
                className="mt-3 inline-block text-xs font-semibold text-royal"
              >
                Pay to unlock →
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-navy/60">
            Upcoming live sessions
          </h3>
          <Link to="/student/live-sessions" className="text-xs font-semibold text-royal">
            View all
          </Link>
        </div>
        <ul className="space-y-2">
          {sessions.map((s) => (
            <li key={s.id} className="rounded-xl border border-navy/8 bg-white px-4 py-3 text-sm">
              <p className="font-semibold text-navy">{s.title}</p>
              <p className="text-xs text-navy/55">
                {s.course?.title} · {formatSessionWindow(s.startsAt, s.endsAt)}
              </p>
            </li>
          ))}
          {sessions.length === 0 ? (
            <p className="text-sm text-navy/50">No upcoming live sessions for your paid courses.</p>
          ) : null}
        </ul>
      </section>

      <section className="mt-8 rounded-xl border border-navy/8 bg-white p-4">
        <h3 className="text-sm font-semibold text-navy">Payment history snapshot</h3>
        <ul className="mt-3 space-y-2">
          {(dash?.payments ?? []).slice(0, 5).map((p) => (
            <li key={p.id} className="flex items-center justify-between text-sm">
              <span className="text-navy/70">{p.course?.title ?? 'Course'}</span>
              <span className="font-medium text-navy">
                {formatKes(p.amount)} · {p.status}
              </span>
            </li>
          ))}
          {(dash?.payments.length ?? 0) === 0 ? (
            <p className="text-sm text-navy/50">No payments yet.</p>
          ) : null}
        </ul>
        <Link to="/student/payments/history" className="mt-3 inline-block text-xs font-semibold text-royal">
          Full payment history →
        </Link>
      </section>
    </div>
  );
}
