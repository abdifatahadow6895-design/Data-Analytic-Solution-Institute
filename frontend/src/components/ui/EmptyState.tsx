import type { LucideIcon } from 'lucide-react';
import { Construction } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: LucideIcon;
}

export function EmptyState({
  title = 'Coming in a later milestone',
  description = 'This screen is scaffolded as part of the foundation. Full functionality will be connected when the corresponding backend feature is implemented.',
  icon: Icon = Construction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-navy/15 bg-white px-6 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-light-grey text-navy/70">
        <Icon size={22} strokeWidth={1.75} />
      </div>
      <h2 className="text-lg font-semibold text-navy">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-navy/55">{description}</p>
    </div>
  );
}
