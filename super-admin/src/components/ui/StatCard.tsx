import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: 'navy' | 'teal' | 'muted';
}

const toneStyles = {
  navy: 'bg-navy text-gold',
  teal: 'bg-gold/15 text-navy',
  muted: 'bg-light-grey text-navy',
} as const;

export function StatCard({ label, value, hint, icon: Icon, tone = 'navy' }: StatCardProps) {
  return (
    <div className="rounded-xl border border-navy/8 bg-white p-5 shadow-sm shadow-navy/5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-navy/45">{label}</p>
          <p className="mt-2 text-2xl font-bold text-navy">{value}</p>
          {hint ? <p className="mt-1 text-xs text-navy/50">{hint}</p> : null}
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${toneStyles[tone]}`}>
          <Icon size={18} strokeWidth={1.75} />
        </div>
      </div>
    </div>
  );
}
