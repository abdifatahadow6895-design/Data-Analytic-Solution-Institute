import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable, StatusBadge, type DataColumn } from '@/components/ui/DataTable';
import { fetchStudentSubscriptions, type SubscriptionDto } from '@/services/billing';

const columns: DataColumn<SubscriptionDto>[] = [
  {
    key: 'course',
    header: 'Course',
    render: (r) => r.course?.title ?? '—',
  },
  {
    key: 'status',
    header: 'Status',
    render: (r) => <StatusBadge status={r.status} />,
  },
  {
    key: 'startsAt',
    header: 'Starts',
    render: (r) => new Date(r.startsAt).toLocaleDateString(),
  },
  {
    key: 'expiresAt',
    header: 'Expires',
    render: (r) => new Date(r.expiresAt).toLocaleDateString(),
  },
  {
    key: 'renew',
    header: 'Action',
    render: (r) =>
      r.status === 'active' || r.status === 'expired' || r.status === 'unpaid' ? (
        <Link
          to={`/student/payments?courseId=${r.course?.id ?? ''}`}
          className="text-xs font-semibold text-royal hover:underline"
        >
          Buy another course
        </Link>
      ) : (
        '—'
      ),
  },
];

export function SubscriptionPage() {
  const [rows, setRows] = useState<SubscriptionDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setRows(await fetchStudentSubscriptions());
      } catch (err) {
        setError(
          isAxiosError(err)
            ? (err.response?.data?.message as string) || 'Failed to load subscriptions'
            : 'Failed to load subscriptions',
        );
      }
    })();
  }, []);

  return (
    <div>
      <PageHeader
        title="Course enrolments"
        description="One-time purchases stay active after verification. Buy additional courses anytime — you are charged only for new selections."
        actions={
          <Link
            to="/student/payments"
            className="rounded-md bg-gold px-3 py-2 text-xs font-semibold text-navy"
          >
            Pay with M-Pesa
          </Link>
        }
      />
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} />
    </div>
  );
}
