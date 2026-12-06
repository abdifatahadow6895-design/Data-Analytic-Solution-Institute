import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import { APP_NAME, APP_SLOGAN } from '@/utils/constants';

type SocialIconProps = { className?: string };

function FacebookIcon({ className }: SocialIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M14 8.5h2.5V5.2C16.1 5.1 15 5 13.8 5 11.3 5 9.6 6.6 9.6 9.5V12H7v3.5h2.6V22h3.4v-6.5H16l.5-3.5h-3.3V9.8c0-1 .3-1.3 1.2-1.3z" />
    </svg>
  );
}

function XTwitterIcon({ className }: SocialIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M17.7 3H20.5l-7.1 8.1L21.5 21h-5.9l-4.6-6-5.3 6H2.9l7.6-8.7L2.5 3h6l4.2 5.5L17.7 3zm-1 16.2h1.6L7.4 4.7H5.7l11 14.5z" />
    </svg>
  );
}

function LinkedInIcon({ className }: SocialIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M6.3 9.2H3.5V20.5h2.8V9.2zM4.9 3.5A1.65 1.65 0 1 0 4.9 6.8 1.65 1.65 0 0 0 4.9 3.5zM20.5 20.5h-2.8v-5.5c0-1.3-.02-3-1.85-3-1.86 0-2.15 1.45-2.15 2.9v5.6H10.9V9.2h2.7v1.5h.04c.38-.7 1.3-1.45 2.68-1.45 2.87 0 3.4 1.9 3.4 4.35v6.9z" />
    </svg>
  );
}

function InstagramIcon({ className }: SocialIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 7.2A4.8 4.8 0 1 0 12 16.8 4.8 4.8 0 0 0 12 7.2zm0 7.9A3.1 3.1 0 1 1 12 8.9a3.1 3.1 0 0 1 0 6.2z" />
      <path d="M17.5 6.3a1.12 1.12 0 1 1-2.24 0 1.12 1.12 0 0 1 2.24 0z" />
      <path d="M12 3.5c-2.3 0-2.6.01-3.5.05-2.2.1-3.85 1.75-3.95 3.95-.04.9-.05 1.2-.05 3.5s.01 2.6.05 3.5c.1 2.2 1.75 3.85 3.95 3.95.9.04 1.2.05 3.5.05s2.6-.01 3.5-.05c2.2-.1 3.85-1.75 3.95-3.95.04-.9.05-1.2.05-3.5s-.01-2.6-.05-3.5c-.1-2.2-1.75-3.85-3.95-3.95-.9-.04-1.2-.05-3.5-.05zm0 1.7c2.26 0 2.53.01 3.42.05 1.6.07 2.76 1.23 2.83 2.83.04.89.05 1.16.05 3.42s-.01 2.53-.05 3.42c-.07 1.6-1.23 2.76-2.83 2.83-.89.04-1.16.05-3.42.05s-2.53-.01-3.42-.05c-1.6-.07-2.76-1.23-2.83-2.83-.04-.89-.05-1.16-.05-3.42s.01-2.53.05-3.42c.07-1.6 1.23-2.76 2.83-2.83.89-.04 1.16-.05 3.42-.05z" />
    </svg>
  );
}

const socialLinks = [
  { label: 'Facebook', Icon: FacebookIcon },
  { label: 'X (Twitter)', Icon: XTwitterIcon },
  { label: 'LinkedIn', Icon: LinkedInIcon },
  { label: 'Instagram', Icon: InstagramIcon },
] as const;

export function PublicFooter() {
  return (
    <footer className="border-t border-navy/10 bg-navy px-6 py-12 text-white">
      <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="md:col-span-1">
          <InstitutionalLogo size="md" variant="lockup" linkToHome inverted />
          <p className="mt-3 text-sm leading-relaxed text-white/65">{APP_SLOGAN}</p>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-gold">Explore</h3>
          <ul className="mt-3 space-y-2 text-sm text-white/70">
            <li>
              <Link to="/about" className="hover:text-white">
                About
              </Link>
            </li>
            <li>
              <Link to="/courses" className="hover:text-white">
                Courses
              </Link>
            </li>
            <li>
              <Link to="/instructors" className="hover:text-white">
                Instructors
              </Link>
            </li>
            <li>
              <Link to="/success-stories" className="hover:text-white">
                Success Stories
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-gold">Learning</h3>
          <ul className="mt-3 space-y-2 text-sm text-white/70">
            <li>
              <Link to="/courses/advanced-excel" className="hover:text-white">
                Advanced Excel
              </Link>
            </li>
            <li>
              <Link to="/courses/kobotoolbox" className="hover:text-white">
                KoboToolbox
              </Link>
            </li>
            <li>
              <Link to="/courses/spss" className="hover:text-white">
                SPSS
              </Link>
            </li>
            <li>
              <Link to="/courses/tableau" className="hover:text-white">
                Tableau
              </Link>
            </li>
            <li>
              <Link to="/courses/sql" className="hover:text-white">
                SQL
              </Link>
            </li>
            <li>
              <Link to="/courses/power-bi" className="hover:text-white">
                Power BI
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-gold">Contact Us</h3>
          <p className="mt-3 text-sm font-medium text-white">{APP_NAME} (DASI)</p>
          <ul className="mt-3 space-y-3 text-sm text-white/70">
            <li className="flex items-start gap-2">
              <Mail size={16} className="mt-0.5 shrink-0 text-gold" aria-hidden />
              <a href="mailto:Dasiinstitute@gmail.com" className="break-all hover:text-white">
                Dasiinstitute@gmail.com
              </a>
            </li>
            <li className="flex items-start gap-2">
              <Phone size={16} className="mt-0.5 shrink-0 text-gold" aria-hidden />
              <a href="tel:+254715238217" className="hover:text-white">
                +254715238217
              </a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin size={16} className="mt-0.5 shrink-0 text-gold" aria-hidden />
              <span>Dadaab Refugee Camp, Fafi, Garissa County, Kenya.</span>
            </li>
          </ul>
          <div className="mt-4 flex gap-3">
            {socialLinks.map(({ label, Icon }) => (
              <a
                key={label}
                href="#"
                aria-label={`${label} (placeholder)`}
                className="rounded-full border border-white/15 p-2 text-white/70 hover:bg-white/10 hover:text-white"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
      </div>

      <p className="mx-auto mt-10 max-w-6xl border-t border-white/10 pt-6 text-xs text-white/40">
        © {new Date().getFullYear()} {APP_NAME} (DASI). {APP_SLOGAN} All rights reserved.
      </p>
    </footer>
  );
}
