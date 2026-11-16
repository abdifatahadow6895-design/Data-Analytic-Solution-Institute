import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Clock3,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';
import { EducationalIllustration } from '@/components/branding/EducationalIllustration';
import { BarChart, DonutChart, LineChart, ProgressRing } from '@/components/charts/SimpleCharts';
import {
  DEMO_ASSIGNMENTS,
  DEMO_ENROLLMENTS,
  DEMO_LIVE_CLASSES,
} from '@/data/demoLearning';
import { DEMO_COURSES } from '@/data/demoCourses';
import { DEMO_SUBSCRIPTIONS } from '@/data/demoPlatform';

export function StudentOverviewPage() {
  const { session } = useAuth();
  const firstName = session?.user.fullName?.split(' ')[0] ?? 'Student';
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month');
  const activeSubs = DEMO_SUBSCRIPTIONS.filter((s) => s.status === 'active');
  const completed = DEMO_ENROLLMENTS.filter((c) => c.progress >= 100).length;
  const inProgress = DEMO_ENROLLMENTS.filter((c) => c.progress > 0 && c.progress < 100).length;
  const notStarted = DEMO_ENROLLMENTS.filter((c) => c.progress === 0).length;
  const avgProgress = Math.round(
    DEMO_ENROLLMENTS.reduce((s, c) => s + c.progress, 0) / Math.max(DEMO_ENROLLMENTS.length, 1),
  );

  const performance =
    period === 'week'
      ? { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], values: [40, 55, 48, 70, 62, 35, 50] }
      : period === 'year'
        ? { labels: ['Q1', 'Q2', 'Q3', 'Q4'], values: [58, 64, 71, 78] }
        : { labels: ['W1', 'W2', 'W3', 'W4'], values: [52, 61, 58, 74] };

  return (
    <div className="space-y-5">
      {/* Welcome banner — blue/purple gradient, illustration only */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#1e3a8a] via-[#4338ca] to-[#7c3aed] px-5 py-6 text-white shadow-lg shadow-indigo-500/20 sm:px-7">
        <div className="relative z-10 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Student portal</p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-[1.75rem]">
              Welcome back, {firstName}!
            </h1>
            <p className="mt-2 max-w-xl text-sm text-white/75">
              Keep your learning streak going — practice daily, join live classes, and finish your
              next assignment.
            </p>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold">
              <Sparkles size={14} className="text-gold" />
              Learning streak: 5 days (demo)
            </div>
          </div>
          <EducationalIllustration scene="learning" className="hidden h-24 w-auto lg:block" />
        </div>
      </section>

      <DemoBanner>
        KPI cards, charts and course lists use demonstration samples. Live enrolment APIs are not
        connected yet.
      </DemoBanner>

      {/* KPI cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: 'My Courses', value: String(DEMO_ENROLLMENTS.length), tone: 'from-violet to-purple', icon: BookOpen },
          { label: 'Completed', value: String(completed), tone: 'from-green to-teal', icon: Award },
          { label: 'In Progress', value: String(inProgress), tone: 'from-cyan to-royal', icon: PlayCircle },
          { label: 'Learning Time', value: '12h', tone: 'from-orange to-violet', icon: Clock3 },
          { label: 'Certificates', value: '0', tone: 'from-royal to-violet', icon: Award },
        ].map((kpi) => (
          <div key={kpi.label} className="overflow-hidden rounded-2xl border border-navy/8 bg-white shadow-sm">
            <div className={`h-1.5 bg-gradient-to-r ${kpi.tone}`} />
            <div className="flex items-center justify-between p-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-navy/45">{kpi.label}</p>
                <p className="mt-1 text-2xl font-bold text-navy">{kpi.value}</p>
              </div>
              <div className={`rounded-xl bg-gradient-to-br ${kpi.tone} p-2.5 text-white`}>
                <kpi.icon size={18} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        {/* Learning progress donut */}
        <section className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy">My Learning Progress</h2>
          <p className="mt-1 text-xs text-navy/50">Overall completion across demo enrolments</p>
          <div className="mt-4 flex justify-center">
            <ProgressRing percent={avgProgress} size={140} color="#8B5CF6" label={`${avgProgress}%`} />
          </div>
          <div className="mt-4">
            <DonutChart
              segments={[
                { label: 'Completed', value: Math.max(completed, 1), color: '#22C55E' },
                { label: 'In progress', value: Math.max(inProgress, 1), color: '#8B5CF6' },
                { label: 'Not started', value: Math.max(notStarted, 1), color: '#CBD5E1' },
              ]}
            />
          </div>
        </section>

        {/* Performance overview */}
        <section className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-navy">Performance Overview</h2>
              <p className="text-xs text-navy/50">Demonstration activity index</p>
            </div>
            <div className="flex rounded-lg border border-navy/10 p-1">
              {(['week', 'month', 'year'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${
                    period === p ? 'bg-violet text-white' : 'text-navy/60 hover:bg-light-grey'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <LineChart labels={performance.labels} values={performance.values} color="#8B5CF6" />
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Upcoming lessons */}
        <section className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy">Upcoming Lessons</h2>
          <ul className="mt-4 space-y-3">
            {DEMO_LIVE_CLASSES.map((item) => (
              <li key={item.id} className="rounded-xl border border-navy/8 bg-violet/5 p-3">
                <p className="text-sm font-medium text-navy">{item.title}</p>
                <p className="mt-1 text-xs text-navy/55">{item.course}</p>
                <p className="mt-1 text-xs text-navy/70">{item.when}</p>
                <button
                  type="button"
                  className="mt-3 w-full rounded-md bg-gradient-to-r from-violet to-royal px-3 py-2 text-xs font-semibold text-white"
                >
                  Join (demo)
                </button>
              </li>
            ))}
          </ul>
          <Link to="/student/live-sessions" className="mt-3 inline-block text-xs font-semibold text-violet">
            All live classes →
          </Link>
        </section>

        {/* Enrolled courses */}
        <section className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy">My Enrolled Courses</h2>
            <Link to="/student/courses" className="text-xs font-semibold text-violet">
              View all
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {DEMO_ENROLLMENTS.map((course) => (
              <div
                key={course.slug}
                className="rounded-xl border border-navy/8 bg-gradient-to-br from-light-grey to-white p-4"
              >
                <div className="mb-3 flex h-16 items-center justify-center rounded-lg bg-gradient-to-r from-violet/15 to-royal/15">
                  <BookOpen className="text-violet" size={22} />
                </div>
                <Badge variant="muted">{course.level}</Badge>
                <h3 className="mt-2 text-sm font-semibold text-navy">{course.title}</h3>
                <p className="mt-1 text-xs text-navy/50">12 lessons · 8 weeks (demo)</p>
                <div className="mt-3 flex items-center justify-between">
                  <ProgressRing percent={course.progress} size={48} color="#7C3AED" />
                  <Link
                    to="/student/courses"
                    className="rounded-md bg-navy px-3 py-2 text-xs font-semibold text-white"
                  >
                    Continue Learning
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy">Assignments</h2>
          <ul className="mt-4 space-y-3">
            {DEMO_ASSIGNMENTS.map((a) => (
              <li key={a.id} className="rounded-xl border border-navy/8 px-3 py-3">
                <p className="text-sm font-medium text-navy">{a.title}</p>
                <p className="mt-1 text-xs text-navy/50">{a.course}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs text-orange">{a.due}</span>
                  <Badge variant="warning">{a.status}</Badge>
                </div>
                <Link
                  to="/student/assignments"
                  className="mt-2 inline-block text-xs font-semibold text-violet"
                >
                  Submit →
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy">Subscription status</h2>
          <ul className="mt-4 space-y-3">
            {activeSubs.slice(0, 3).map((sub) => (
              <li key={sub.id} className="rounded-xl border border-navy/8 px-3 py-3">
                <p className="text-sm font-medium text-navy">{sub.course}</p>
                <div className="mt-2 flex justify-between text-xs">
                  <Badge variant="teal">{sub.status}</Badge>
                  <span className="text-navy/45">Renews {sub.renews}</span>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/student/subscription" className="mt-3 inline-block text-xs font-semibold text-violet">
            Manage subscriptions →
          </Link>
        </section>

        <section className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy">Recommended Courses</h2>
          <ul className="mt-4 space-y-3">
            {DEMO_COURSES.slice(0, 3).map((c) => (
              <li key={c.slug} className="rounded-xl border border-navy/8 px-3 py-3">
                <p className="text-sm font-medium text-navy">{c.title}</p>
                <p className="mt-1 line-clamp-2 text-xs text-navy/55">{c.summary}</p>
                <Link
                  to="/student/catalog"
                  className="mt-2 inline-block text-xs font-semibold text-violet"
                >
                  View Course →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-navy">Weekly activity (demo)</h2>
        <BarChart
          labels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}
          values={[2, 4, 3, 5, 4, 1, 2]}
          color="#8B5CF6"
          secondaryColor="#22D3EE"
        />
      </section>
    </div>
  );
}
