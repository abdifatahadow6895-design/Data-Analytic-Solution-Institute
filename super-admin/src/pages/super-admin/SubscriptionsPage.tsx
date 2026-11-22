import { useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { SearchInput } from '@/components/ui/SearchInput';
import { DataTable, StatusBadge, type DataColumn } from '@/components/ui/DataTable';
import { fetchAdminSubscriptions, type AdminSubscriptionDto } from '@/services/billing';

export function SubscriptionsPage() {
  const [rows, setRows] = useState<AdminSubscriptionDto[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setRows(await fetchAdminSubscriptions());
      } catch (err) {
        setError(
          isAxiosError(err)
            ? (err.response?.data?.message as string) || 'Failed to load subscriptions'
            : 'Failed to load subscriptions',
        );
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (s) =>
        !q ||
        s.student?.fullName.toLowerCase().includes(q) ||
        s.course?.title.toLowerCase().includes(q) ||
        s.status.toLowerCase().includes(q),
    );
  }, [rows, query]);

  const columns: DataColumn<AdminSubscriptionDto>[] = [
    { key: 'student', header: 'Student', render: (r) => r.student?.fullName ?? '—' },
    { key: 'course', header: 'Course', render: (r) => r.course?.title ?? '—' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'starts',
      header: 'Starts',
      render: (r) => new Date(r.startsAt).toLocaleDateString(),
    },
    {
      key: 'expires',
      header: 'Expires',
      render: (r) => new Date(r.expiresAt).toLocaleDateString(),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Subscriptions"
        description="Active, pending, unpaid and expired course subscriptions across the institute."
      />
      {error ? <p className="mb-3 text-sm text-red-300">{error}</p> : null}
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search subscriptions…"
        className="mb-4 sm:max-w-sm"
      />
      <DataTable columns={columns} rows={filtered} rowKey={(r) => r.id} tone="dark" />
    </div>
  );
}
