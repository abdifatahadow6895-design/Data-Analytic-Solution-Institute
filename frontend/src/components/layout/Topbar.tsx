import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, HelpCircle, LogOut, Menu, Search, Settings, UserCircle } from 'lucide-react';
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');

  const settingsPath =
    variant === 'teacher'
      ? '/teacher/settings'
      : variant === 'student'
        ? '/student/settings'
        : '/super-admin/settings';

  const profilePath =
    variant === 'teacher'
      ? '/teacher/settings'
      : variant === 'student'
        ? '/student/settings'
        : settingsPath;

  const initials = (user?.fullName ?? 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header
      className={`sticky top-0 z-30 flex items-center justify-between gap-4 border-b px-4 py-3 backdrop-blur sm:px-6 ${
        dark ? 'border-white/10 bg-[#0a1020]/90' : 'border-navy/8 bg-white/90'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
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
        <div className="hidden min-w-0 sm:block">
          <p className={`text-sm font-semibold ${dark ? 'text-white' : 'text-navy'}`}>{title}</p>
        </div>
        <form
          className="relative hidden max-w-md flex-1 md:block"
          onSubmit={(e) => e.preventDefault()}
        >
          <Search
            size={14}
            className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${
              dark ? 'text-slate-500' : 'text-navy/40'
            }`}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
            aria-label="Global search"
            className={`w-full rounded-full border py-2 pl-9 pr-3 text-sm outline-none ${
              dark
                ? 'border-white/10 bg-white/5 text-white placeholder:text-slate-500'
                : 'border-navy/10 bg-light-grey text-navy placeholder:text-navy/40'
            }`}
          />
        </form>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {isPreview ? <Badge variant="warning">PREVIEW</Badge> : null}
        <button
          type="button"
          className={`rounded-full border p-2 ${
            dark
              ? 'border-white/10 text-slate-300 hover:bg-white/10'
              : 'border-navy/10 text-navy/70 hover:bg-light-grey'
          }`}
          aria-label="Notifications"
        >
          <Bell size={16} />
        </button>
        <button
          type="button"
          className={`hidden rounded-full border p-2 sm:inline-flex ${
            dark
              ? 'border-white/10 text-slate-300 hover:bg-white/10'
              : 'border-navy/10 text-navy/70 hover:bg-light-grey'
          }`}
          aria-label="Help"
        >
          <HelpCircle size={16} />
        </button>

        {user ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-2 sm:pr-3 ${
                dark ? 'border-white/10 hover:bg-white/10' : 'border-navy/10 hover:bg-light-grey'
              }`}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet to-royal text-xs font-bold text-white">
                {initials}
              </span>
              <span className={`hidden text-left text-xs sm:block ${dark ? 'text-white' : 'text-navy'}`}>
                <span className="block font-semibold">{user.fullName.split(' ')[0]}</span>
                <span className={dark ? 'text-slate-400' : 'text-navy/45'}>
                  {ROLE_DISPLAY_LABEL[user.role]}
                </span>
              </span>
            </button>
            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-navy/10 bg-white py-1 shadow-lg"
              >
                <Link
                  to={profilePath}
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-navy hover:bg-light-grey"
                >
                  <UserCircle size={14} /> Profile
                </Link>
                <Link
                  to={settingsPath}
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-navy hover:bg-light-grey"
                >
                  <Settings size={14} /> Settings
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    void signOut();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-navy hover:bg-light-grey"
                >
                  <LogOut size={14} /> Sign out
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <Link
            to="/login"
            className="rounded-md bg-navy px-3 py-2 text-xs font-semibold text-white"
          >
            Sign in
          </Link>
        )}
        {!isAuthenticated && !user ? null : null}
      </div>
    </header>
  );
}
