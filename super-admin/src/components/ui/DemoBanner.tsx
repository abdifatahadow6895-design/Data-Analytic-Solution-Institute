import { Info } from 'lucide-react';

interface DemoBannerProps {
  children?: React.ReactNode;
  className?: string;
  tone?: 'light' | 'dark';
}

/** Visible label for demonstration-only content that is not backed by live APIs. */
export function DemoBanner({
  children = 'Demonstration data — not connected to live database records yet.',
  className = '',
  tone = 'light',
}: DemoBannerProps) {
  const dark = tone === 'dark';
  return (
    <div
      className={`mb-6 flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${
        dark
          ? 'border-amber-400/30 bg-amber-400/10 text-amber-100'
          : 'border-amber-200 bg-amber-50 text-amber-900'
      } ${className}`}
    >
      <Info size={18} className="mt-0.5 shrink-0" />
      <p>{children}</p>
    </div>
  );
}
