import { Link } from 'react-router-dom';
import {
  BookOpen,
  ClipboardList,
  FileUp,
  GraduationCap,
  PenSquare,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';
import { EducationalIllustration } from '@/components/branding/EducationalIllustration';
import { BarChart, DonutChart } from '@/components/charts/SimpleCharts';
import { DEMO_COURSES } from '@/data/demoCourses';
import { DEMO_STUDENTS } from '@/data/demoPlatform';
import { DEMO_ASSIGNMENTS, DEMO_LIVE_CLASSES } from '@/data/demoLearning';

const DEMO_TIMETABLE = [
  { title: 'Fundamentals lab', course: 'Data Analytics Fundamentals', date: 'Mon 17 Mar', start: '18:00', end: '19:30' },
  { title: 'SQL clinic', course: 'SQL for Analysts', date: 'Wed 19 Mar', start: '19:00', end: '20:00' },
  { title: 'Python notebooks', course: 'Python for Data Analysis', date: 'Thu 20 Mar', start: '19:00', end: '20:30' },
] as const;

export function TeacherOverviewPage() {
  const { session } = useAuth();
  const name = session?.user.fullName?.split(' ')[0] ?? 'Teacher';

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f766e] via-[#1d4ed8] to-[#6d28d9] px-5 py-6 text-white shadow-lg sm:px-7">
        <div className="relative z-10 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan">Teacher workspace</p>
            <h1 className="mt-1.5 text-2xl font-bold sm:text-[1.75rem]">Welcome, {name}</h1>
            <p className="mt-2 text-sm text-white/75">
              Department: Data Analytics (demo) · Manage authorised courses, classes and grading.
            </p>
          </div>
          <EducationalIllustration scene="teaching" className="hidden h-24 w-auto lg:block" />
        </div>
      </section>

      <DemoBanner>
        Teaching KPIs, charts and schedules use demonstration samples. Teachers only manage courses
        they are authorised for once assignment APIs are live.
      </DemoBanner>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'My Courses', value: String(DEMO_COURSES.length), tone: 'from-royal to-violet', icon: BookOpen },
          { label: 'Total Students', value: String(DEMO_STUDENTS.length), tone: 'from-teal to-cyan', icon: Users },
          { label: 'Active Assignments', value: String(DEMO_ASSIGNMENTS.length), tone: 'from-orange to-violet', icon: ClipboardList },
          { label: 'Pending Grading', value: '2', tone: 'from-purple to-royal', icon: GraduationCap },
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
        <section className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy">Teaching Overview</h2>
          <p className="mt-1 text-xs text-navy/50">Activity mix (demo)</p>
          <div className="mt-4">
            <DonutChart
              segments={[
                { label: 'Classes conducted', value: 12, color: '#2563EB' },
                { label: 'Assignments given', value: 8, color: '#8B5CF6' },
                { label: 'Quizzes created', value: 5, color: '#22D3EE' },
                { label: 'Content uploaded', value: 15, color: '#14B8A6' },
              ]}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm xl:col-span-2">
          <h2 className="text-base font-semibold text-navy">Student Progress by Course</h2>
          <p className="mt-1 text-xs text-navy/50">Relative completion index (demo)</p>
          <div className="mt-4">
            <BarChart
              labels={DEMO_COURSES.slice(0, 5).map((c) => c.title.split(' ')[0])}
              values={[78, 64, 82, 71, 55]}
              color="#2563EB"
              secondaryColor="#F97316"
            />
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy">My Courses</h2>
            <Badge>Authorised courses only</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-navy/10 text-xs uppercase tracking-wide text-navy/45">
                <tr>
                  <th className="px-3 py-2">Course</th>
                  <th className="px-3 py-2">Code</th>
                  <th className="px-3 py-2">Students</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {DEMO_COURSES.slice(0, 4).map((course, i) => (
                  <tr key={course.slug} className="border-b border-navy/5">
                    <td className="px-3 py-3 font-medium text-navy">{course.title}</td>
                    <td className="px-3 py-3 text-navy/55">DASI-{100 + i}</td>
                    <td className="px-3 py-3 text-navy/70">{4 + i * 3}</td>
                    <td className="px-3 py-3">
                      <Badge variant="teal">Active</Badge>
                    </td>
                    <td className="px-3 py-3">
                      <Link to="/teacher/courses" className="text-xs font-semibold text-violet">
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy">Class Schedule</h2>
          <ul className="mt-4 space-y-3">
            {DEMO_TIMETABLE.map((row) => (
              <li key={row.title} className="rounded-xl border border-navy/8 bg-cyan/5 px-3 py-3">
                <p className="text-sm font-medium text-navy">{row.title}</p>
                <p className="mt-1 text-xs text-navy/55">{row.course}</p>
                <p className="mt-1 text-xs text-navy/70">
                  {row.date} · {row.start}–{row.end}
                </p>
                <Link to="/teacher/schedule" className="mt-2 inline-block text-xs font-semibold text-royal">
                  Open schedule →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy">Assignments & Quizzes</h2>
          <ul className="mt-4 space-y-3">
            {DEMO_ASSIGNMENTS.map((a) => (
              <li key={a.id} className="flex items-center justify-between rounded-xl border border-navy/8 px-3 py-3">
                <div>
                  <p className="text-sm font-medium text-navy">{a.title}</p>
                  <p className="text-xs text-navy/50">{a.course} · {a.due}</p>
                </div>
                <Link to="/teacher/assignments" className="text-xs font-semibold text-violet">
                  Grade
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/teacher/assignments" className="rounded-md bg-navy px-3 py-2 text-xs font-semibold text-white">
              Create Assignment
            </Link>
            <Link to="/teacher/quizzes" className="rounded-md border border-navy/15 px-3 py-2 text-xs font-semibold text-navy">
              Create Quiz
            </Link>
          </div>
        </section>

        <section className="rounded-2xl border border-navy/8 bg-gradient-to-br from-navy to-[#1e3a8a] p-5 text-white shadow-sm">
          <h2 className="text-base font-semibold">Quick Actions</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {[
              { to: '/teacher/courses/new', label: 'Create Course', icon: PenSquare },
              { to: '/teacher/assignments', label: 'Create Assignment', icon: ClipboardList },
              { to: '/teacher/quizzes', label: 'Create Quiz', icon: GraduationCap },
              { to: '/teacher/resources', label: 'Upload Material', icon: FileUp },
            ].map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-3 text-sm font-medium hover:bg-white/15"
              >
                <a.icon size={16} />
                {a.label}
              </Link>
            ))}
          </div>
          <p className="mt-4 text-xs text-white/60">
            Live classes this week: {DEMO_LIVE_CLASSES.length} (demo)
          </p>
        </section>
      </div>
    </div>
  );
}
