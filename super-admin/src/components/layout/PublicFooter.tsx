import { Link } from 'react-router-dom';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import { APP_NAME, APP_SLOGAN } from '@/utils/constants';

export function PublicFooter() {
  return (
    <footer className="border-t border-navy/10 bg-white px-6 py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-md">
          <InstitutionalLogo size="md" variant="lockup" linkToHome />
          <p className="mt-3 text-sm leading-relaxed text-navy/55">{APP_SLOGAN}</p>
        </div>
        <div className="flex flex-wrap gap-5 text-sm text-navy/60">
          <Link to="/courses" className="hover:text-navy">
            Courses
          </Link>
          <Link to="/contact" className="hover:text-navy">
            Contact
          </Link>
          <Link to="/auth/login" className="hover:text-navy">
            Sign in
          </Link>
          <Link to="/auth/register" className="hover:text-navy">
            Register
          </Link>
        </div>
      </div>
      <p className="mx-auto mt-8 max-w-6xl text-xs text-navy/40">
        © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
      </p>
    </footer>
  );
}
