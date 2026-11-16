import { MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';

export function CommunicationPage() {
  return (
    <DashboardPage
      title="Communication"
      description="Messages and announcements for your authorised students."
      icon={MessageSquare}
    >
      <DemoBanner>Messaging and announcements are scaffolded until engagement APIs are live.</DemoBanner>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Link to="/teacher/messages" className="rounded-xl border border-navy/8 bg-white px-4 py-4 text-sm font-semibold shadow-sm">
          Messages →
        </Link>
        <Link to="/teacher/announcements" className="rounded-xl border border-navy/8 bg-white px-4 py-4 text-sm font-semibold shadow-sm">
          Announcements →
        </Link>
      </div>
    </DashboardPage>
  );
}
