import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import type { NavSection } from '@/types/navigation';
import type { UserRole } from '@/types';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';

export type DashboardVariant = 'super_admin' | 'admin' | 'teacher' | 'student';

interface SidebarProps {
  sections: NavSection[];
  role: UserRole;
  open: boolean;
  onClose: () => void;
  variant: DashboardVariant;
}

const variantStyles: Record<
  DashboardVariant,
  {
    shell: string;
    brand: string;
    section: string;
    link: string;
    active: string;
    border: string;
  }
> = {
  super_admin: {
    shell: 'bg-[#070d1a] text-white',
    brand: 'text-gold',
    section: 'text-white/35',
    link: 'text-white/70 hover:bg-white/8 hover:text-white',
    active: 'bg-gold text-navy font-semibold',
    border: 'border-white/10',
  },
  admin: {
    shell: 'bg-[#050914] text-white',
    brand: 'text-violet-300',
    section: 'text-white/40',
    link: 'text-white/70 hover:bg-white/8 hover:text-white',
    active: 'bg-gradient-to-r from-violet-600 to-blue-600 text-white font-semibold',
    border: 'border-white/10',
  },
  teacher: {
    shell: 'bg-[#0f1b3d] text-white',
    brand: 'text-cyan',
    section: 'text-white/40',
    link: 'text-white/70 hover:bg-white/8 hover:text-white',
    active: 'bg-gradient-to-r from-violet to-royal text-white font-semibold shadow-md shadow-violet/30',
    border: 'border-white/10',
  },
  student: {
    shell: 'bg-[#0f1b3d] text-white',
    brand: 'text-purple',
    section: 'text-white/40',
    link: 'text-white/70 hover:bg-white/8 hover:text-white',
    active: 'bg-gradient-to-r from-violet to-royal text-white font-semibold shadow-md shadow-violet/30',
    border: 'border-white/10',
  },
};

const roleLabel: Record<UserRole, string> = {
  super_admin: 'Super Admin Control',
  admin: 'Admin Console',
  teacher: 'Teacher Workspace',
  student: 'Student Portal',
};

const exactMatchPaths = new Set([
  '/super-admin/dashboard',
  '/teacher',
  '/student',
]);

export function Sidebar({ sections, role, open, onClose, variant }: SidebarProps) {
  const styles = variantStyles[variant];
  const inverted = true;

  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-navy/40 lg:hidden"
          onClick={onClose}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${styles.shell} ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className={`flex items-start justify-between gap-2 border-b px-3.5 py-3.5 ${styles.border}`}>
          <div className="min-w-0">
            <InstitutionalLogo
              size="sm"
              variant="lockup"
              inverted={inverted}
              className="[&_p]:text-[12px]"
            />
            <p className={`mt-1.5 px-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] ${styles.brand}`}>
              {roleLabel[role]}
            </p>
          </div>
          <button
            type="button"
            className="rounded-md p-1 lg:hidden"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3">
          {sections.map((section) => (
            <div key={section.title} className="mb-4">
              <p
                className={`mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider ${styles.section}`}
              >
                {section.title}
              </p>
              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const soon = item.status === 'soon';
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        end={exactMatchPaths.has(item.path)}
                        onClick={onClose}
                        title={soon ? 'Scaffold only — not ready for demonstration' : undefined}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition ${
                            isActive ? styles.active : styles.link
                          } ${soon && !isActive ? 'opacity-70' : ''}`
                        }
                      >
                        <Icon size={16} strokeWidth={1.75} />
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {soon ? (
                          <span className="shrink-0 rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-gold">
                            Soon
                          </span>
                        ) : null}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
