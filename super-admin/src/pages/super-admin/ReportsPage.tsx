import { PageHeader } from '@/components/ui/PageHeader';

export function ReportsPage() {
  return (
    <div>
      <PageHeader title="Reports" description="This report builder is not available." />
      <p className="text-sm text-white/70">
        Sample charts and sample totals have been removed. Use Students, Payments, Enrolments, and Subscriptions for the records stored in the database.
      </p>
    </div>
  );
}
