import { PageHeader } from '@/components/ui/PageHeader';

export function SystemMonitoringPage() {
  return (
    <div>
      <PageHeader title="System management" description="Live infrastructure monitoring is not connected." />
      <p className="text-sm text-white/70">
        Sample service statuses have been removed. The API health check is GET /api/health. It does not report payment or database details.
      </p>
    </div>
  );
}
