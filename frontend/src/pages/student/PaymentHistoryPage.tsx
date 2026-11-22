import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable, StatusBadge, type DataColumn } from '@/components/ui/DataTable';
import { fetchStudentPayments, formatKes, type PaymentDto } from '@/services/billing';

const columns: DataColumn<PaymentDto>[] = [
  {
    key: 'course',
    header: 'Course',
    render: (r) => r.course?.title ?? '—',
  },
  {
    key: 'amount',
    header: 'Amount',
    render: (r) => formatKes(r.amount),
  },
  {
    key: 'status',
    header: 'Status',
    render: (r) => <StatusBadge status={r.status} />,
  },
  {
    key: 'mode',
    header: 'Mode',
    render: (r) => r.mode,
  },
  {
    key: 'date',
    header: 'Date',
    render: (r) => new Date(r.createdAt).toLocaleString(),
  },
];

export function PaymentHistoryPage() {
  const [rows, setRows] = useState<PaymentDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setRows(await fetchStudentPayments());
      } catch (err) {
        setError(
          isAxiosError(err)
            ? (err.response?.data?.message as string) || 'Failed to load payment history'
            : 'Failed to load payment history',
        );
      }
    })();
  }, []);

  return (
    <div>
      <PageHeader
        title="Payment History"
        description="Your M-Pesa payment records for course subscriptions."
      />
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} />
    </div>
  );
}
