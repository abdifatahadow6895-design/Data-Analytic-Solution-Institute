import { Library } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';

export function ResourcesPage() {
  return (
    <DashboardPage
      title="Resources"
      description="Learning materials, lessons and downloadable resources for your courses."
      icon={Library}
    >
      <DemoBanner>Resource library links to scaffold screens until content APIs are connected.</DemoBanner>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {[
          { to: '/student/lessons', label: 'Recorded lessons' },
          { to: '/student/materials', label: 'PDF materials' },
          { to: '/student/catalog', label: 'Course catalogue' },
          { to: '/student/payments/history', label: 'Payment history' },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="rounded-xl border border-navy/8 bg-white px-4 py-4 text-sm font-semibold text-navy shadow-sm hover:border-violet/40"
          >
            {item.label} →
          </Link>
        ))}
      </div>
    </DashboardPage>
  );
}
