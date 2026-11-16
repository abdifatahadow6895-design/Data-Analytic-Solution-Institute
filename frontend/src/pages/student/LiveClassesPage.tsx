import { CalendarDays } from 'lucide-react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { DEMO_LIVE_CLASSES } from '@/data/demoLearning';

export function LiveClassesPage() {
  return (
    <DashboardPage
      title="Live Classes"
      description="Upcoming live sessions for your enrolled programmes."
      icon={CalendarDays}
    >
      <DemoBanner>Live class list is demonstration data — Meet links are not production URLs.</DemoBanner>
      <ul className="mt-4 space-y-3">
        {DEMO_LIVE_CLASSES.map((item) => (
          <li key={item.id} className="rounded-xl border border-navy/8 bg-white px-4 py-4 shadow-sm">
            <p className="font-semibold text-navy">{item.title}</p>
            <p className="mt-1 text-sm text-navy/55">{item.course}</p>
            <p className="mt-1 text-xs text-navy/70">{item.when}</p>
            <button
              type="button"
              className="mt-3 rounded-md bg-gradient-to-r from-violet to-royal px-4 py-2 text-xs font-semibold text-white"
            >
              Join class (demo)
            </button>
          </li>
        ))}
      </ul>
    </DashboardPage>
  );
}
