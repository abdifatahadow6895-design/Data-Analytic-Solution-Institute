import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { DataTable, StatusBadge, type DataColumn } from '@/components/ui/DataTable';
import { DEMO_SUBSCRIPTIONS, type DemoSubscription } from '@/data/demoPlatform';
import { Link } from 'react-router-dom';

const columns: DataColumn<DemoSubscription>[] = [
  { key: 'course', header: 'Course', render: (r) => r.course },
  { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'renews', header: 'Renews', render: (r) => r.renews },
];

export function SubscriptionPage() {
  return (
    <div>
      <PageHeader
        title="Monthly subscription status"
        description="Track active and expired course subscriptions."
        actions={
          <Link
            to="/student/payments"
            className="rounded-md bg-gold px-3 py-2 text-xs font-semibold text-navy"
          >
            Pay with M-Pesa
          </Link>
        }
      />
      <DemoBanner>
        Subscription rows are demonstration samples for the review meeting.
      </DemoBanner>
      <DataTable columns={columns} rows={DEMO_SUBSCRIPTIONS} rowKey={(r) => r.id} />
    </div>
  );
}
