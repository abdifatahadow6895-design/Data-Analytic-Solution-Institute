import { Link } from 'react-router-dom';
import dasiLogo from '@/assets/branding/dasi-logo.jpg';
import { APP_NAME, APP_SLOGAN } from '@/utils/constants';

type LogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero';

const sizeClass: Record<LogoSize, string> = {
  xs: 'h-8 w-8',
  sm: 'h-10 w-10',
  md: 'h-12 w-12',
  lg: 'h-16 w-16',
  xl: 'h-24 w-24',
  hero: 'h-32 w-32 sm:h-40 sm:w-40 md:h-48 md:w-48',
};

export interface InstitutionalLogoProps {
  /** Visual size of the crest mark */
  size?: LogoSize;
  /** mark = crest only; lockup = crest + name; stacked = crest + name + slogan */
  variant?: 'mark' | 'lockup' | 'stacked';
  /** When true, wraps the logo in a link to home */
  linkToHome?: boolean;
  /** Text color treatment for dark backgrounds */
  inverted?: boolean;
  className?: string;
  /** Override default alt text */
  alt?: string;
}

/**
 * Official Data Analytic Solution Institute crest.
 * Uses the original logo asset without cropping or distortion (object-contain).
 */
export function InstitutionalLogo({
  size = 'md',
  variant = 'mark',
  linkToHome = false,
  inverted = false,
  className = '',
  alt = APP_NAME,
}: InstitutionalLogoProps) {
  const nameClass = inverted ? 'text-white' : 'text-navy';
  const sloganClass = inverted ? 'text-white/70' : 'text-navy/60';

  const mark = (
    <img
      src={dasiLogo}
      alt={alt}
      className={`${sizeClass[size]} object-contain object-center select-none`}
      draggable={false}
      decoding="async"
    />
  );

  const content =
    variant === 'mark' ? (
      mark
    ) : (
      <div
        className={`flex ${
          variant === 'stacked' ? 'flex-col items-center text-center' : 'items-center'
        } gap-3`}
      >
        {mark}
        <div className={variant === 'stacked' ? 'max-w-xs' : 'min-w-0'}>
          <p
            className={`font-semibold leading-snug tracking-tight ${nameClass} ${
              size === 'xs' || size === 'sm' ? 'text-sm' : 'text-base'
            }`}
          >
            {APP_NAME}
          </p>
          {(variant === 'stacked' || size === 'lg' || size === 'xl' || size === 'hero') && (
            <p className={`mt-0.5 text-xs leading-snug ${sloganClass}`}>{APP_SLOGAN}</p>
          )}
        </div>
      </div>
    );

  const wrapped = linkToHome ? (
    <Link to="/" className="inline-flex shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold">
      {content}
    </Link>
  ) : (
    content
  );

  return <div className={`inline-flex shrink-0 ${className}`}>{wrapped}</div>;
}
