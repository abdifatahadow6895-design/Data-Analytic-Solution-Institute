import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar, type DashboardVariant } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import type { NavSection } from '@/types/navigation';
import type { UserRole } from '@/types';

interface DashboardShellProps {
  role: UserRole;
  sections: NavSection[];
  title: string;
  variant: DashboardVariant;
}

const shellBg: Record<DashboardVariant, string> = {
  /** Screenshot 4 — very dark navy analytics for Super Admin */
  super_admin: 'bg-[#050914]',
  /** Dark analytics workspace for Admin (same design language, institute ops) */
  admin: 'bg-[#070b16]',
  teacher: 'bg-light-grey',
  student: 'bg-[#F4F7FB]',
};

export function DashboardShell({ role, sections, title, variant }: DashboardShellProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className={`flex min-h-screen ${shellBg[variant]}`}>
      <Sidebar
        role={role}
        sections={sections}
        open={open}
        onClose={() => setOpen(false)}
        variant={variant}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={title} onMenuClick={() => setOpen(true)} variant={variant} />
        <main
          className={`flex-1 px-3.5 py-5 sm:px-5 lg:px-6 ${
            variant === 'admin' || variant === 'super_admin' ? 'text-slate-100' : ''
          }`}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
