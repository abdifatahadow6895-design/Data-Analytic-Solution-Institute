import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Search, X } from 'lucide-react';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';

const links = [
  { to: '/', label: 'Home' },
  { to: '/courses', label: 'Courses' },
  { to: '/instructors', label: 'Instructors' },
  { to: '/about', label: 'About' },
  { to: '/success-stories', label: 'Success Stories' },
  { to: '/contact', label: 'Contact' },
] as const;

interface PublicNavbarProps {
  variant?: 'transparent' | 'solid';
}

export function PublicNavbar({ variant = 'solid' }: PublicNavbarProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const transparent = variant === 'transparent';

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/courses?q=${encodeURIComponent(q)}` : '/courses');
    setOpen(false);
  }

  return (
    <header
      className={`relative z-30 w-full ${
        transparent
          ? 'absolute inset-x-0 top-0 bg-transparent'
          : 'border-b border-navy/8 bg-white/95 backdrop-blur'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-6 py-3.5 lg:py-4">
        <InstitutionalLogo size="sm" variant="lockup" linkToHome inverted={transparent} />

        <nav className="hidden items-center gap-0.5 xl:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm font-medium transition ${
                  transparent
                    ? isActive
                      ? 'text-gold'
                      : 'text-white/85 hover:text-gold'
                    : isActive
                      ? 'text-navy font-semibold'
                      : 'text-navy/65 hover:text-navy'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <form onSubmit={onSearch} className="relative hidden xl:block">
            <Search
              size={14}
              className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${
                transparent ? 'text-white/45' : 'text-navy/40'
              }`}
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search…"
              aria-label="Search courses"
              className={`w-36 rounded-full border py-1.5 pl-8 pr-3 text-xs outline-none ${
                transparent
                  ? 'border-white/20 bg-white/10 text-white placeholder:text-white/40'
                  : 'border-navy/10 bg-light-grey text-navy placeholder:text-navy/40'
              }`}
            />
          </form>
          <Link
            to="/login"
            className={`px-3 py-2 text-sm font-medium ${
              transparent ? 'text-white hover:text-gold' : 'text-navy/70 hover:text-navy'
            }`}
          >
            Sign in
          </Link>
          <Link
            to="/register-and-pay"
            className="rounded-md bg-gold px-4 py-2 text-sm font-semibold text-navy shadow-sm transition hover:brightness-105"
          >
            Register Now
          </Link>
        </div>

        <button
          type="button"
          className={`rounded-md border p-2 lg:hidden ${
            transparent ? 'border-white/25 text-white' : 'border-navy/15 text-navy'
          }`}
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {open ? (
        <div
          className={`border-t px-6 py-4 lg:hidden ${
            transparent ? 'border-white/15 bg-navy/95 text-white' : 'border-navy/8 bg-white text-navy'
          }`}
        >
          <form onSubmit={onSearch} className="mb-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses…"
              className="w-full rounded-md border border-navy/10 bg-white px-3 py-2 text-sm text-navy"
            />
          </form>
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-semibold"
              >
                {link.label}
              </NavLink>
            ))}
            <Link to="/login" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm font-semibold">
              Sign in
            </Link>
            <Link
              to="/register-and-pay"
              onClick={() => setOpen(false)}
              className="mt-1 rounded-md bg-gold px-3 py-2 text-center text-sm font-semibold text-navy"
            >
              Register Now
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
