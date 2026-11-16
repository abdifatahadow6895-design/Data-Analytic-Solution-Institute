interface BadgeProps {
  children: React.ReactNode;
  variant?: 'teal' | 'navy' | 'muted' | 'warning';
}

const variants = {
  teal: 'bg-teal/15 text-teal',
  navy: 'bg-navy/10 text-navy',
  muted: 'bg-light-grey text-navy/60',
  warning: 'bg-amber-100 text-amber-800',
} as const;

export function Badge({ children, variant = 'teal' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${variants[variant]}`}
    >
      {children}
    </span>
  );
}
