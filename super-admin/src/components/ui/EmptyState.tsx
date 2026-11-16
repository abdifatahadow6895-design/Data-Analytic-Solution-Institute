import type { LucideIcon } from 'lucide-react';
import { Construction } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  tone?: 'light' | 'dark';
}

export function EmptyState({
  title = 'Coming in a later milestone',
  description = 'This screen is scaffolded as part of the foundation. Full functionality will be connected when the corresponding backend feature is implemented.',
  icon: Icon = Construction,
  tone = 'dark',
}: EmptyStateProps) {
  const dark = tone === 'dark';
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-16 text-center ${
        dark
          ? 'border-white/15 bg-[#0f172a]'
          : 'border-navy/15 bg-white'
      }`}
    >
      <div
        className={`mb-4 flex h-12 w-12 items-center justify-center rounded-full ${
          dark ? 'bg-white/10 text-slate-300' : 'bg-light-grey text-navy/70'
        }`}
      >
        <Icon size={22} strokeWidth={1.75} />
      </div>
      <h2 className={`text-lg font-semibold ${dark ? 'text-white' : 'text-navy'}`}>{title}</h2>
      <p
        className={`mt-2 max-w-md text-sm leading-relaxed ${
          dark ? 'text-slate-400' : 'text-navy/55'
        }`}
      >
        {description}
      </p>
    </div>
  );
}
