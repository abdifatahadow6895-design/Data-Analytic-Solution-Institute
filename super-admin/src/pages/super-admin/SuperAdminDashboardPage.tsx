import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  CreditCard,
  GraduationCap,
  Shield,
  Users,
} from 'lucide-react';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';
import { DataTable, StatusBadge, type DataColumn } from '@/components/ui/DataTable';
import { BarChart, DonutChart, LineChart } from '@/components/charts/SimpleCharts';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import {
  DEMO_AUDIT,
  DEMO_PAYMENTS,
  DEMO_STUDENTS,
  DEMO_TEACHERS,
  DEMO_ADMINISTRATORS,
} from '@/data/demoPlatform';
import { DEMO_COURSES } from '@/data/demoCourses';
import {
  DEMO_COURSE_PERFORMANCE,
  DEMO_ENROLLMENT_TREND,
  DEMO_REVENUE_TREND,
} from '@/data/demoLearning';

interface LiveStats {
  totalUsers: number;
  administrators: number;
  teachers: number;
  students: number;
  suspendedAccounts: number;
  superAdmins: number;
}

const paymentColumns: DataColumn<(typeof DEMO_PAYMENTS)[number]>[] = [
  { key: 'student', header: 'Student', render: (r) => r.student },
  { key: 'course', header: 'Course', render: (r) => r.course },
  { key: 'amount', header: 'Amount', render: (r) => r.amount },
  { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'date', header: 'Date', render: (r) => r.date },
];

function DarkKpi({
  label,
  value,
  hint,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: typeof Users;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-white/8 bg-[#0f172a] p-5 shadow-lg shadow-black/20">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white">{value}</p>
          {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
        </div>
        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl"
          style={{ background: `${accent}22`, color: accent }}
        >
          <Icon size={20} strokeWidth={1.75} />
        </div>
      </div>
    </div>
  );
}

export function SuperAdminDashboardPage() {
  const { isAuthenticated, isPreview } = useAuth();
  const [liveStats, setLiveStats] = useState<LiveStats | null>(null);
  const [statsNote, setStatsNote] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || isPreview) {
      setStatsNote('Preview mode — showing demonstration metrics only.');
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get('/super-admin/dashboard');
        if (!cancelled) {
          setLiveStats(data.data.stats as LiveStats);
          setStatsNote('Live user counts loaded from the Super Admin API.');
        }
      } catch {
        if (!cancelled) {
          setStatsNote(
            'Could not load live Super Admin stats. Demonstration metrics shown below.',
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isPreview]);

  const adminCount = liveStats?.administrators ?? DEMO_ADMINISTRATORS.length;
  const teacherCount = liveStats?.teachers ?? DEMO_TEACHERS.length;
  const studentCount = liveStats?.students ?? DEMO_STUDENTS.length;
  const userCount =
    liveStats?.totalUsers ??
    DEMO_ADMINISTRATORS.length + DEMO_TEACHERS.length + DEMO_STUDENTS.length + 1;
  const demoRevenue =
    DEMO_PAYMENTS.filter((p) => p.status === 'success').length * 4000;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#4c1d95] via-[#3730a3] to-[#0ea5e9] px-6 py-7 text-white shadow-lg sm:px-8">
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              Platform control plane
            </p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Super Admin dashboard</h1>
            <p className="mt-2 max-w-2xl text-sm text-white/75">
              Higher privilege than Admin — users, roles, revenue, system health and institution-wide
              oversight.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="warning">SUPER_ADMIN</Badge>
            <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 text-xs font-semibold">
              Above Admin
            </span>
          </div>
        </div>
        {/* Educational illustration — no human photos */}
        <svg
          aria-hidden
          className="pointer-events-none absolute -right-4 bottom-0 hidden h-28 w-40 opacity-80 lg:block"
          viewBox="0 0 160 100"
        >
          <rect x="20" y="20" width="100" height="60" rx="8" fill="#1e1b4b" />
          <rect x="35" y="55" width="12" height="18" rx="2" fill="#22D3EE" />
          <rect x="55" y="45" width="12" height="28" rx="2" fill="#8B5CF6" />
          <rect x="75" y="35" width="12" height="38" rx="2" fill="#F97316" />
          <circle cx="130" cy="40" r="16" fill="#14B8A6" opacity="0.9" />
        </svg>
      </section>

      <DemoBanner tone="dark">{statsNote}</DemoBanner>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DarkKpi label="Total Users" value={String(userCount)} icon={Users} accent="#8B5CF6" hint="Platform-wide" />
        <DarkKpi label="Total Courses" value={String(DEMO_COURSES.length)} icon={BookOpen} accent="#3B82F6" hint="Demo catalogue" />
        <DarkKpi label="Enrolments" value={String(studentCount)} icon={GraduationCap} accent="#22D3EE" hint="Demo / live mix" />
        <DarkKpi
          label="Revenue"
          value={`KES ${demoRevenue.toLocaleString()}`}
          icon={CreditCard}
          accent="#F97316"
          hint="Demo success × sample"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="rounded-2xl border border-white/8 bg-[#0f172a] p-5 xl:col-span-2">
          <h2 className="text-sm font-semibold text-white">Enrolments Overview</h2>
          <p className="mb-4 text-xs text-slate-500">Monthly enrolment volume (demo)</p>
          <LineChart
            labels={DEMO_ENROLLMENT_TREND.labels}
            values={DEMO_ENROLLMENT_TREND.values}
            color="#A78BFA"
            dark
          />
        </section>
        <section className="rounded-2xl border border-white/8 bg-[#0f172a] p-5">
          <h2 className="text-sm font-semibold text-white">Users by Role</h2>
          <p className="mb-4 text-xs text-slate-500">Directory mix</p>
          <DonutChart
            dark
            segments={[
              { label: 'Students', value: studentCount, color: '#22D3EE' },
              { label: 'Teachers', value: teacherCount, color: '#8B5CF6' },
              { label: 'Admins', value: adminCount, color: '#F97316' },
            ]}
          />
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-2xl border border-white/8 bg-[#0f172a] p-5">
          <h2 className="text-sm font-semibold text-white">Course Performance</h2>
          <p className="mb-4 text-xs text-slate-500">Relative engagement (demo)</p>
          <BarChart
            labels={DEMO_COURSE_PERFORMANCE.labels}
            values={DEMO_COURSE_PERFORMANCE.values}
            color="#8B5CF6"
            secondaryColor="#22D3EE"
            dark
          />
        </section>
        <section className="rounded-2xl border border-white/8 bg-[#0f172a] p-5">
          <h2 className="text-sm font-semibold text-white">Revenue & Growth</h2>
          <p className="mb-4 text-xs text-slate-500">Indexed monthly samples (demo)</p>
          <LineChart
            labels={DEMO_REVENUE_TREND.labels}
            values={DEMO_REVENUE_TREND.values}
            color="#F97316"
            dark
          />
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <section className="rounded-2xl border border-white/8 bg-[#0f172a] p-5 xl:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Recent Activity / Payments</h2>
            <Link to="/super-admin/payments" className="text-xs font-semibold text-violet-300">
              Payments →
            </Link>
          </div>
          <DataTable columns={paymentColumns} rows={DEMO_PAYMENTS} rowKey={(r) => r.id} tone="dark" />
        </section>
        <section className="rounded-2xl border border-white/8 bg-[#0f172a] p-5 xl:col-span-2">
          <h2 className="text-sm font-semibold text-white">System Health</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex justify-between border-b border-white/5 pb-2 text-slate-300">
              <span>API</span>
              <Badge variant="teal">Operational</Badge>
            </li>
            <li className="flex justify-between border-b border-white/5 pb-2 text-slate-300">
              <span>Auth service</span>
              <Badge variant="teal">Operational</Badge>
            </li>
            <li className="flex justify-between border-b border-white/5 pb-2 text-slate-300">
              <span>Suspended accounts</span>
              <strong className="text-white">
                {liveStats?.suspendedAccounts ??
                  DEMO_STUDENTS.filter((s) => s.status === 'suspended').length}
              </strong>
            </li>
            <li className="flex justify-between text-slate-300">
              <span>Super Admins</span>
              <strong className="text-white">{liveStats?.superAdmins ?? '—'}</strong>
            </li>
          </ul>
          <div className="mt-5 grid gap-2">
            {[
              { to: '/super-admin/live-sessions', label: 'Live Sessions', icon: Activity },
              { to: '/super-admin/students', label: 'Students', icon: GraduationCap },
              { to: '/super-admin/roles', label: 'Roles & permissions', icon: Shield },
              { to: '/super-admin/monitoring', label: 'System management', icon: Activity },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-sm text-slate-200 hover:border-cyan-400/40"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-white/8 bg-[#0f172a] p-5">
        <h2 className="text-sm font-semibold text-white">Audit trail (demo)</h2>
        <ul className="mt-4 divide-y divide-white/5">
          {DEMO_AUDIT.map((event) => (
            <li
              key={event.id}
              className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-medium text-white">{event.action}</p>
                <p className="text-xs text-slate-500">{event.actor}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={event.success ? 'success' : 'failed'} />
                <span className="text-xs text-slate-500">{event.at}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
