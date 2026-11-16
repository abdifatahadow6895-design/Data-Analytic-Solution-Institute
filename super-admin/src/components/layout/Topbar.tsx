import { Link } from 'react-router-dom';
import { LogOut, Menu } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Badge } from '@/components/ui/Badge';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import { ROLE_DISPLAY_LABEL } from '@/utils/roles';
import type { DashboardVariant } from '@/components/layout/Sidebar';

interface TopbarProps {
  title: string;
  onMenuClick: () => void;
  variant?: DashboardVariant;
}

export function Topbar({ title, onMenuClick, variant = 'student' }: TopbarProps) {
  const { session, signOut, isPreview, isAuthenticated } = useAuth();
  const user = session?.user;
  const dark = variant === 'admin' || variant === 'super_admin';

  return (
    <header
      className={`sticky top-0 z-30 flex items-center justify-between gap-4 border-b px-4 py-3 backdrop-blur sm:px-6 ${
        dark
          ? 'border-white/10 bg-[#0a1020]/90'
          : 'border-navy/8 bg-white/90'
      }`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          className={`rounded-md border p-2 lg:hidden ${
            dark ? 'border-white/15 text-white' : 'border-navy/10 text-navy'
          }`}
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>
        <InstitutionalLogo
          size="xs"
          variant="mark"
          inverted={dark}
          className="hidden sm:inline-flex lg:hidden"
        />
        <div>
          <p className={`text-sm font-semibold ${dark ? 'text-white' : 'text-navy'}`}>{title}</p>
          <p className={`hidden text-xs sm:block ${dark ? 'text-slate-400' : 'text-navy/45'}`}>
            {isPreview
              ? 'UI preview only — not a real authenticated session'
              : isAuthenticated
                ? 'Signed in securely'
                : 'Authentication required'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {isPreview ? <Badge variant="warning">PREVIEW MODE</Badge> : null}
        {user ? (
          <>
            <div className="hidden text-right sm:block">
              <p className={`text-sm font-medium ${dark ? 'text-white' : 'text-navy'}`}>
                {user.fullName}
              </p>
              <p className={`text-xs ${dark ? 'text-slate-400' : 'text-navy/45'}`}>{user.email}</p>
            </div>
            <Badge variant={dark ? 'muted' : 'navy'}>{ROLE_DISPLAY_LABEL[user.role]}</Badge>
            <button
              type="button"
              onClick={() => {
                void signOut();
              }}
              className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold transition ${
                dark
                  ? 'border-white/15 text-white hover:bg-white/10'
                  : 'border-navy/10 text-navy hover:bg-light-grey'
              }`}
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </>
        ) : (
          <Link
            to="/auth/login"
            className="rounded-md bg-navy px-3 py-2 text-xs font-semibold text-white"
          >
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
