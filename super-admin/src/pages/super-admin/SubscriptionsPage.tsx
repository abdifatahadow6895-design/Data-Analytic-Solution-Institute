import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { SearchInput } from '@/components/ui/SearchInput';
import { DataTable, StatusBadge, type DataColumn } from '@/components/ui/DataTable';
import { DEMO_SUBSCRIPTIONS, type DemoSubscription } from '@/data/demoPlatform';

export function SubscriptionsPage() {
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_SUBSCRIPTIONS.filter(
      (s) =>
        !q ||
        s.student.toLowerCase().includes(q) ||
        s.course.toLowerCase().includes(q) ||
        s.status.toLowerCase().includes(q),
    );
  }, [query]);

  const columns: DataColumn<DemoSubscription>[] = [
    { key: 'student', header: 'Student', render: (r) => r.student },
    { key: 'course', header: 'Course', render: (r) => r.course },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'renews', header: 'Renews', render: (r) => r.renews },
  ];

  return (
    <div>
      <PageHeader
        title="Subscription management"
        description="Oversee subscription states across all courses and students."
      />
      <DemoBanner>
        Subscription table uses demonstration records. Activation after M-Pesa success is not live.
      </DemoBanner>
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search subscriptions…"
        className="mb-4 sm:max-w-sm"
      />
      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} />
    </div>
  );
}
