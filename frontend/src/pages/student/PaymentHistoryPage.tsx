import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { DataTable, StatusBadge, type DataColumn } from '@/components/ui/DataTable';
import { DEMO_PAYMENTS, type DemoPayment } from '@/data/demoPlatform';

const columns: DataColumn<DemoPayment>[] = [
  { key: 'course', header: 'Course', render: (r) => r.course },
  { key: 'amount', header: 'Amount', render: (r) => r.amount },
  { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'date', header: 'Date', render: (r) => r.date },
];

export function PaymentHistoryPage() {
  return (
    <div>
      <PageHeader
        title="Payment history"
        description="Review previous M-Pesa transactions."
      />
      <DemoBanner>
        History rows are shared demonstration samples — not your personal live ledger.
      </DemoBanner>
      <DataTable columns={columns} rows={DEMO_PAYMENTS} rowKey={(r) => r.id} />
    </div>
  );
}
