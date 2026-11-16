import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';

const links = [
  { to: '/', label: 'Home' },
  { to: '/courses', label: 'Courses' },
  { to: '/contact', label: 'Contact' },
] as const;

interface PublicNavbarProps {
  variant?: 'transparent' | 'solid';
}

export function PublicNavbar({ variant = 'solid' }: PublicNavbarProps) {
  const [open, setOpen] = useState(false);
  const transparent = variant === 'transparent';

  return (
    <header
      className={`${
        transparent
          ? 'absolute inset-x-0 top-0 z-20'
          : 'sticky top-0 z-20 border-b border-navy/8 bg-white/95 backdrop-blur'
      }`}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-4">
        <InstitutionalLogo
          size="sm"
          variant="lockup"
          linkToHome
          inverted={transparent}
          className="min-w-0 [&_p]:hidden sm:[&_p]:block"
        />

        <div className="hidden items-center gap-6 md:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `text-sm font-medium transition ${
                  transparent
                    ? isActive
                      ? 'text-gold'
                      : 'text-white/75 hover:text-white'
                    : isActive
                      ? 'text-royal'
                      : 'text-navy/65 hover:text-navy'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <Link
            to="/auth/login"
            className={`text-sm font-medium ${
              transparent ? 'text-white/80 hover:text-white' : 'text-navy/70 hover:text-navy'
            }`}
          >
            Sign in
          </Link>
          <Link
            to="/auth/register"
            className="rounded-md bg-gold px-4 py-2 text-sm font-semibold text-navy transition hover:brightness-105"
          >
            Get started
          </Link>
        </div>

        <button
          type="button"
          className={`rounded-md p-2 md:hidden ${transparent ? 'text-white' : 'text-navy'}`}
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {open ? (
        <div className="border-t border-navy/10 bg-white px-6 py-4 md:hidden">
          <div className="mb-4">
            <InstitutionalLogo size="sm" variant="lockup" linkToHome />
          </div>
          <div className="flex flex-col gap-3">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="text-sm font-medium text-navy"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <Link
              to="/auth/login"
              className="text-sm font-medium text-navy"
              onClick={() => setOpen(false)}
            >
              Sign in
            </Link>
            <Link
              to="/auth/register"
              className="rounded-md bg-gold px-4 py-2 text-center text-sm font-semibold text-navy"
              onClick={() => setOpen(false)}
            >
              Get started
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
