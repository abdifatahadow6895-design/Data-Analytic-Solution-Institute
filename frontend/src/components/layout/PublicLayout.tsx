import { Outlet } from 'react-router-dom';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { SiteStatusBanner } from '@/components/layout/SiteStatusBanner';

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-light-grey">
      <SiteStatusBanner />
      <PublicNavbar />
      <Outlet />
      <PublicFooter />
    </div>
  );
}
