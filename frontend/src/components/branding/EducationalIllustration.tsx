/** Decorative educational SVG scenes — no human photographs. */

type Scene = 'hero' | 'learning' | 'teaching' | 'analytics' | 'certificate';

interface EducationalIllustrationProps {
  scene?: Scene;
  className?: string;
}

export function EducationalIllustration({
  scene = 'hero',
  className = '',
}: EducationalIllustrationProps) {
  if (scene === 'certificate') {
    return (
      <svg viewBox="0 0 200 160" className={className} aria-hidden>
        <defs>
          <linearGradient id="certG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        <rect x="40" y="28" width="120" height="90" rx="10" fill="url(#certG)" opacity="0.9" />
        <rect x="52" y="42" width="96" height="10" rx="4" fill="#fff" opacity="0.85" />
        <rect x="64" y="62" width="72" height="8" rx="3" fill="#fff" opacity="0.55" />
        <circle cx="100" cy="100" r="14" fill="#F5C518" />
        <path d="M100 92 v16 M92 100 h16" stroke="#0B1F4A" strokeWidth="3" />
      </svg>
    );
  }

  if (scene === 'analytics') {
    return (
      <svg viewBox="0 0 220 160" className={className} aria-hidden>
        <rect x="20" y="30" width="180" height="110" rx="16" fill="#1e1b4b" />
        <rect x="40" y="100" width="18" height="25" rx="4" fill="#22D3EE" />
        <rect x="68" y="80" width="18" height="45" rx="4" fill="#8B5CF6" />
        <rect x="96" y="60" width="18" height="65" rx="4" fill="#2563EB" />
        <rect x="124" y="70" width="18" height="55" rx="4" fill="#14B8A6" />
        <rect x="152" y="50" width="18" height="75" rx="4" fill="#F97316" />
        <path
          d="M40 95 L70 75 L100 55 L130 65 L160 45"
          fill="none"
          stroke="#F5C518"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (scene === 'teaching') {
    return (
      <svg viewBox="0 0 220 160" className={className} aria-hidden>
        <defs>
          <linearGradient id="teachG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
        <rect x="30" y="24" width="160" height="100" rx="14" fill="url(#teachG)" />
        <rect x="48" y="42" width="70" height="8" rx="3" fill="#fff" opacity="0.8" />
        <rect x="48" y="58" width="100" height="6" rx="3" fill="#fff" opacity="0.45" />
        <rect x="48" y="72" width="88" height="6" rx="3" fill="#fff" opacity="0.35" />
        <circle cx="160" cy="70" r="22" fill="#22D3EE" opacity="0.9" />
        <path d="M152 70 h16 M160 62 v16" stroke="#0B1F4A" strokeWidth="3" />
        <rect x="70" y="118" width="80" height="10" rx="4" fill="#0B1F4A" opacity="0.25" />
      </svg>
    );
  }

  if (scene === 'learning') {
    return (
      <svg viewBox="0 0 220 160" className={className} aria-hidden>
        <circle cx="110" cy="80" r="54" fill="#EEF2FF" />
        <path
          d="M70 90 Q110 40 150 90"
          fill="none"
          stroke="#7C3AED"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <rect x="78" y="88" width="64" height="40" rx="8" fill="#2563EB" />
        <rect x="88" y="98" width="20" height="14" rx="2" fill="#22D3EE" />
        <rect x="114" y="98" width="20" height="14" rx="2" fill="#F5C518" />
        <circle cx="110" cy="52" r="16" fill="#8B5CF6" />
        <path d="M110 44 v16 M102 52 h16" stroke="#fff" strokeWidth="2.5" />
      </svg>
    );
  }

  /* hero */
  return (
    <svg viewBox="0 0 420 320" className={className} aria-hidden>
      <defs>
        <linearGradient id="heroBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4C1D95" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
        <linearGradient id="screenG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="100%" stopColor="#312E81" />
        </linearGradient>
      </defs>
      <rect width="420" height="320" rx="28" fill="url(#heroBg)" opacity="0.15" />
      <ellipse cx="300" cy="250" rx="110" ry="28" fill="#7C3AED" opacity="0.15" />
      {/* laptop */}
      <rect x="90" y="70" width="220" height="140" rx="12" fill="url(#screenG)" />
      <rect x="104" y="84" width="192" height="112" rx="6" fill="#0F172A" />
      <rect x="118" y="140" width="16" height="36" rx="3" fill="#22D3EE" />
      <rect x="144" y="120" width="16" height="56" rx="3" fill="#8B5CF6" />
      <rect x="170" y="100" width="16" height="76" rx="3" fill="#2563EB" />
      <rect x="196" y="110" width="16" height="66" rx="3" fill="#14B8A6" />
      <rect x="222" y="90" width="16" height="86" rx="3" fill="#F97316" />
      <path
        d="M118 130 L150 110 L180 95 L210 105 L250 80"
        fill="none"
        stroke="#F5C518"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x="70" y="210" width="260" height="16" rx="6" fill="#1E293B" />
      <rect x="120" y="226" width="160" height="8" rx="4" fill="#334155" />
      {/* graduation cap */}
      <g transform="translate(300,40)">
        <polygon points="40,20 80,40 40,60 0,40" fill="#7C3AED" />
        <rect x="34" y="40" width="12" height="28" fill="#4C1D95" />
        <circle cx="70" cy="42" r="5" fill="#F5C518" />
        <line x1="70" y1="47" x2="70" y2="70" stroke="#F5C518" strokeWidth="2" />
      </g>
      {/* floating icons */}
      <circle cx="60" cy="100" r="22" fill="#8B5CF6" opacity="0.9" />
      <path d="M52 100 h16 M60 92 v16" stroke="#fff" strokeWidth="2.5" />
      <circle cx="350" cy="180" r="18" fill="#22D3EE" opacity="0.9" />
      <rect x="342" y="172" width="16" height="16" rx="3" fill="#0B1F4A" opacity="0.35" />
    </svg>
  );
}
