import { CalendarDays } from 'lucide-react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { DEMO_LIVE_CLASSES } from '@/data/demoLearning';

export function SchedulePage() {
  return (
    <DashboardPage
      title="Classes & Schedule"
      description="Timetable and live class sessions for your authorised courses."
      icon={CalendarDays}
    >
      <DemoBanner>Schedule rows are demonstration samples — calendar APIs pending.</DemoBanner>
      <ul className="mt-4 space-y-3">
        {DEMO_LIVE_CLASSES.map((item) => (
          <li key={item.id} className="rounded-xl border border-navy/8 bg-white px-4 py-4 shadow-sm">
            <p className="font-semibold text-navy">{item.title}</p>
            <p className="mt-1 text-sm text-navy/55">{item.course}</p>
            <p className="mt-1 text-xs text-navy/70">{item.when}</p>
            <p className="mt-1 text-xs text-royal">{item.mode}</p>
          </li>
        ))}
      </ul>
    </DashboardPage>
  );
}
