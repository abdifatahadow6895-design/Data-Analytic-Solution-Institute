import { ClipboardList } from 'lucide-react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';
import { DEMO_ASSIGNMENTS } from '@/data/demoLearning';

export function AssignmentsPage() {
  return (
    <DashboardPage
      title="Assignments"
      description="View deadlines and submit course assignments."
      icon={ClipboardList}
    >
      <DemoBanner>Assignment rows are demonstration samples — submission APIs are pending.</DemoBanner>
      <ul className="mt-4 space-y-3">
        {DEMO_ASSIGNMENTS.map((item) => (
          <li key={item.id} className="rounded-xl border border-navy/8 bg-white px-4 py-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-navy">{item.title}</p>
                <p className="mt-1 text-sm text-navy/55">{item.course}</p>
                <p className="mt-1 text-xs text-orange">{item.due}</p>
              </div>
              <Badge variant="warning">{item.status}</Badge>
            </div>
            <button
              type="button"
              className="mt-3 rounded-md border border-navy/15 px-4 py-2 text-xs font-semibold text-navy"
            >
              Submit (pending API)
            </button>
          </li>
        ))}
      </ul>
    </DashboardPage>
  );
}
