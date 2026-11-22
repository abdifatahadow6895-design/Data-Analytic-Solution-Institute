import { useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { SearchInput } from '@/components/ui/SearchInput';
import { DataTable, StatusBadge, type DataColumn } from '@/components/ui/DataTable';
import { fetchAdminEnrolments, type AdminEnrolmentDto } from '@/services/billing';

export function EnrolmentsPage() {
  const [rows, setRows] = useState<AdminEnrolmentDto[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setRows(await fetchAdminEnrolments());
      } catch (err) {
        setError(
          isAxiosError(err)
            ? (err.response?.data?.message as string) || 'Failed to load enrolments'
            : 'Failed to load enrolments',
        );
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (e) =>
        !q ||
        e.student?.fullName.toLowerCase().includes(q) ||
        e.course?.title.toLowerCase().includes(q),
    );
  }, [rows, query]);

  const columns: DataColumn<AdminEnrolmentDto>[] = [
    { key: 'student', header: 'Student', render: (r) => r.student?.fullName ?? '—' },
    { key: 'email', header: 'Email', render: (r) => r.student?.email ?? '—' },
    { key: 'course', header: 'Course', render: (r) => r.course?.title ?? '—' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'enrolledAt',
      header: 'Enrolled',
      render: (r) => new Date(r.enrolledAt).toLocaleString(),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Enrolments"
        description="Course enrolments created after verified successful subscription payments."
      />
      {error ? <p className="mb-3 text-sm text-red-300">{error}</p> : null}
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search enrolments…"
        className="mb-4 sm:max-w-sm"
      />
      <DataTable columns={columns} rows={filtered} rowKey={(r) => r.id} tone="dark" />
    </div>
  );
}
