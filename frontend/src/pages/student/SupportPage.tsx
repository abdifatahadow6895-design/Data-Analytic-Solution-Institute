import { HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';

export function SupportPage() {
  return (
    <DashboardPage
      title="Support"
      description="Get help with enrolment, payments, live classes and account access."
      icon={HelpCircle}
    >
      <DemoBanner>
        Support ticketing is not connected. Use Contact on the public site or messages when available.
      </DemoBanner>
      <div className="mt-4 space-y-3">
        <Link
          to="/student/messages"
          className="block rounded-xl border border-navy/8 bg-white px-4 py-4 text-sm font-semibold text-navy shadow-sm"
        >
          Open messages →
        </Link>
        <a
          href="/contact"
          className="block rounded-xl border border-navy/8 bg-white px-4 py-4 text-sm font-semibold text-navy shadow-sm"
        >
          Public contact form →
        </a>
      </div>
    </DashboardPage>
  );
}
