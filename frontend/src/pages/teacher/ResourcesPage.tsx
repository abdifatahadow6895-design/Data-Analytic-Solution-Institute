import { FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';

export function ResourcesPage() {
  return (
    <DashboardPage
      title="Resources"
      description="Upload learning materials and manage recorded lessons."
      icon={FileText}
    >
      <DemoBanner>Upload actions require content APIs — links open scaffold screens.</DemoBanner>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Link to="/teacher/materials" className="rounded-xl border border-navy/8 bg-white px-4 py-4 text-sm font-semibold shadow-sm">
          PDF materials →
        </Link>
        <Link to="/teacher/lessons" className="rounded-xl border border-navy/8 bg-white px-4 py-4 text-sm font-semibold shadow-sm">
          Recorded lessons →
        </Link>
      </div>
    </DashboardPage>
  );
}
