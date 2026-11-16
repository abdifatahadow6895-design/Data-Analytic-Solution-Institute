import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import type { LucideIcon } from 'lucide-react';

interface DashboardPageProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  children?: React.ReactNode;
  tone?: 'light' | 'dark';
}

/** Standard scaffold page for dashboard sections awaiting feature implementation. */
export function DashboardPage({
  title,
  description,
  icon,
  children,
  tone = 'dark',
}: DashboardPageProps) {
  return (
    <div>
      <PageHeader title={title} description={description} tone={tone} />
      {children ?? (
        <EmptyState
          tone={tone}
          icon={icon}
          title="Not ready for demonstration"
          description="This screen is a scaffold only. It is not a completed feature — functionality will appear when the corresponding backend module is implemented."
        />
      )}
    </div>
  );
}
