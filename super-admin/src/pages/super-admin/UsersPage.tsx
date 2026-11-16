import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';

export function UsersPage() {
  return (
    <DashboardPage
      title="Users"
      description="Platform-wide user directory — administrators, teachers and students."
      icon={Users}
    >
      <DemoBanner tone="dark">
        Use the dedicated directories below. Live user counts load from the Super Admin API when signed
        in.
      </DemoBanner>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          { to: '/super-admin/administrators', label: 'Administrators' },
          { to: '/super-admin/teachers', label: 'Teachers' },
          { to: '/super-admin/students', label: 'Students' },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="rounded-xl border border-white/10 bg-[#0f172a] px-4 py-4 text-sm font-semibold text-white hover:border-violet/40"
          >
            {item.label} →
          </Link>
        ))}
      </div>
    </DashboardPage>
  );
}
