import { ClipboardList } from 'lucide-react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';

export function EnrolmentsPage() {
  return (
    <DashboardPage
      title="Enrolments"
      description="Platform-wide enrolment oversight."
      icon={ClipboardList}
    >
      <DemoBanner tone="dark">
        Enrolment ledger APIs are not connected for Super Admin yet. Empty state shown honestly.
      </DemoBanner>
      <div className="mt-4 rounded-xl border border-dashed border-white/15 bg-[#0f172a] p-8 text-center text-sm text-slate-400">
        No enrolment records loaded.
      </div>
    </DashboardPage>
  );
}
