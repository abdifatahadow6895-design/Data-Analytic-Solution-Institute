import { ClipboardCheck } from 'lucide-react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';

const DEMO_QUIZZES = [
  { title: 'SQL joins check-in', course: 'SQL for Analysts', due: 'Opens Fri', status: 'Scheduled' },
  { title: 'Python fundamentals quiz', course: 'Python for Data Analysis', due: 'Due in 5 days', status: 'Available' },
] as const;

export function QuizzesPage() {
  return (
    <DashboardPage
      title="Exams & Quizzes"
      description="Scheduled quizzes and examinations for your enrolled courses."
      icon={ClipboardCheck}
    >
      <DemoBanner>Quiz schedule below is demonstration data — exam APIs are pending.</DemoBanner>
      <ul className="mt-4 space-y-3">
        {DEMO_QUIZZES.map((q) => (
          <li key={q.title} className="rounded-xl border border-navy/8 bg-white px-4 py-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-navy">{q.title}</p>
                <p className="mt-1 text-sm text-navy/55">{q.course}</p>
                <p className="mt-1 text-xs text-violet">{q.due}</p>
              </div>
              <Badge variant="muted">{q.status}</Badge>
            </div>
          </li>
        ))}
      </ul>
    </DashboardPage>
  );
}
