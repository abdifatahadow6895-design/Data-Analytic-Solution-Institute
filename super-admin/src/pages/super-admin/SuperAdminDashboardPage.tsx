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
import { Badge } from '@/components/ui/Badge';
import { DonutChart } from '@/components/charts/SimpleCharts';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';

interface LiveStats {
  totalUsers: number;
  teachers: number;
  pendingTeachers?: number;
  students: number;
  activeStudents?: number;
  approvedTeachers?: number;
  totalCourses?: number;
  suspendedAccounts: number;
  superAdmins: number;
  publishedCourses?: number;
  pendingPayments?: number;
}

interface AuditEvent {
  id: string;
  action: string;
  resource: string;
  success: boolean;
  at: string;
}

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
  const [audit, setAudit] = useState<AuditEvent[]>([]);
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
          setAudit((data.data.audit as AuditEvent[]) ?? []);
          setStatsNote('Counts and recent audit events loaded from the API.');
        }
      } catch {
        if (!cancelled) {
          setStatsNote('Live user counts are unavailable.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isPreview]);

  const teacherCount = liveStats?.approvedTeachers ?? liveStats?.teachers;
  const studentCount = liveStats?.students;
  const superAdminCount = liveStats?.superAdmins;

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
              Sole management authority — users, courses, payments, subscriptions, live sessions and
              institution-wide oversight.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="warning">SUPER_ADMIN</Badge>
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

      {statsNote ? <p className="text-sm text-slate-300">{statsNote}</p> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DarkKpi
          label="Total students"
          value={studentCount === undefined ? '—' : String(studentCount)}
          icon={GraduationCap}
          accent="#22D3EE"
          hint={liveStats?.activeStudents === undefined ? 'Live student accounts' : `${liveStats.activeStudents} active`}
        />
        <DarkKpi
          label="Pending payments"
          value={liveStats?.pendingPayments === undefined ? '—' : String(liveStats.pendingPayments)}
          icon={CreditCard}
          accent="#F97316"
          hint="Awaiting Super Admin verification"
        />
        <DarkKpi
          label="Approved teachers"
          value={teacherCount === undefined ? '—' : String(teacherCount)}
          icon={Users}
          accent="#8B5CF6"
          hint={liveStats?.pendingTeachers === undefined ? 'Active teachers' : `${liveStats.pendingTeachers} applications pending`}
        />
        <DarkKpi
          label="Courses"
          value={(liveStats?.totalCourses ?? liveStats?.publishedCourses) === undefined ? '—' : String(liveStats?.totalCourses ?? liveStats?.publishedCourses)}
          icon={BookOpen}
          accent="#3B82F6"
          hint="Published catalogue courses"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="rounded-2xl border border-white/8 bg-[#0f172a] p-5 xl:col-span-2">
          <h2 className="text-sm font-semibold text-white">Enrolments and revenue</h2>
          <p className="mt-2 text-sm text-slate-400">
            Sample charts have been removed. Open Enrolments and Payments for the records stored in the database.
          </p>
        </section>
        <section className="rounded-2xl border border-white/8 bg-[#0f172a] p-5">
          <h2 className="text-sm font-semibold text-white">Users by role</h2>
          <p className="mb-4 text-xs text-slate-500">
            {liveStats ? 'Live directory counts' : 'Live counts not loaded'}
          </p>
          <DonutChart
            dark
            segments={[
              { label: 'Students', value: studentCount ?? 0, color: '#22D3EE' },
              { label: 'Teachers', value: teacherCount ?? 0, color: '#8B5CF6' },
              { label: 'Super Admins', value: superAdminCount ?? 0, color: '#F5C518' },
            ]}
          />
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <section className="rounded-2xl border border-white/8 bg-[#0f172a] p-5 xl:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Payments</h2>
            <Link to="/super-admin/payments" className="text-xs font-semibold text-violet-300">
              Open live payments →
            </Link>
          </div>
          <p className="text-sm text-slate-400">
            {liveStats?.pendingPayments === undefined
              ? 'Pending payments load with the dashboard.'
              : `${liveStats.pendingPayments} payment(s) waiting for verification. Open Payments to approve or reject a reference.`}
          </p>
        </section>
        <section className="rounded-2xl border border-white/8 bg-[#0f172a] p-5 xl:col-span-2">
          <h2 className="text-sm font-semibold text-white">System Health</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex justify-between border-b border-white/5 pb-2 text-slate-300">
              <span>Pending teachers</span>
              <strong className="text-white">{liveStats?.pendingTeachers ?? '—'}</strong>
            </li>
            <li className="flex justify-between border-b border-white/5 pb-2 text-slate-300">
              <span>Suspended accounts</span>
              <strong className="text-white">
                {liveStats ? liveStats.suspendedAccounts : '—'}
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
        <h2 className="text-sm font-semibold text-white">Recent audit events</h2>
        {audit.length === 0 ? (
          <p className="mt-2 text-sm text-slate-400">No audit events have been loaded yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-white/5">
            {audit.map((event) => (
              <li key={event.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-white">{event.action}</p>
                  <p className="text-xs text-slate-500">{event.resource || '—'}</p>
                </div>
                <span className="text-xs text-slate-500">{event.success ? 'ok' : 'failed'} · {event.at}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
