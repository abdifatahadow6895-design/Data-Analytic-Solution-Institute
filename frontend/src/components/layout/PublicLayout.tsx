import { Outlet } from 'react-router-dom';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-light-grey">
      <PublicNavbar />
      <Outlet />
      <PublicFooter />
    </div>
  );
}
