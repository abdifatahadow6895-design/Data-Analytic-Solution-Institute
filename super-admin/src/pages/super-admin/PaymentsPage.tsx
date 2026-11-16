import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { SearchInput } from '@/components/ui/SearchInput';
import { DataTable, StatusBadge, type DataColumn } from '@/components/ui/DataTable';
import { DEMO_PAYMENTS, type DemoPayment } from '@/data/demoPlatform';

export function PaymentsPage() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | DemoPayment['status']>('all');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_PAYMENTS.filter((p) => {
      const matchesStatus = status === 'all' || p.status === status;
      const matchesQuery =
        !q ||
        p.student.toLowerCase().includes(q) ||
        p.course.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [query, status]);

  const columns: DataColumn<DemoPayment>[] = [
    { key: 'id', header: 'Reference', render: (r) => r.id },
    { key: 'student', header: 'Student', render: (r) => r.student },
    { key: 'course', header: 'Course', render: (r) => r.course },
    { key: 'amount', header: 'Amount', render: (r) => r.amount },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'date', header: 'Date', render: (r) => r.date },
  ];

  return (
    <div>
      <PageHeader
        title="Payment management"
        description="Monitor and reconcile platform-wide M-Pesa payment activity."
      />
      <DemoBanner>
        These payment rows are demonstration samples only. No live M-Pesa settlements are processed
        in this build.
      </DemoBanner>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search payments…"
          className="sm:max-w-sm"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
          className="rounded-md border border-navy/15 bg-white px-3 py-2.5 text-sm outline-none focus:border-royal"
        >
          <option value="all">All statuses</option>
          <option value="success">Success</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
        </select>
      </div>
      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} />
    </div>
  );
}
