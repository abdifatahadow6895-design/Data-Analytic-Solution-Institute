import { useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { SearchInput } from '@/components/ui/SearchInput';
import { DataTable, StatusBadge, type DataColumn } from '@/components/ui/DataTable';
import api from '@/services/api';

interface StudentRow {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  status: string;
  createdAt: string;
  lastLoginAt?: string;
}

export function StudentsPage() {
  const [rows, setRows] = useState<StudentRow[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await api.get('/payments/manage/students');
        setRows((res.data?.data?.students as StudentRow[]) ?? []);
      } catch (err) {
        setError(
          isAxiosError(err)
            ? (err.response?.data?.message as string) || 'Failed to load students'
            : 'Failed to load students',
        );
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (s) =>
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.phoneNumber ?? '').toLowerCase().includes(q),
    );
  }, [rows, query]);

  const columns: DataColumn<StudentRow>[] = [
    { key: 'fullName', header: 'Name', render: (r) => r.fullName },
    { key: 'email', header: 'Email', render: (r) => r.email },
    { key: 'phone', header: 'Phone', render: (r) => r.phoneNumber || '—' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'createdAt',
      header: 'Registered',
      render: (r) => new Date(r.createdAt).toLocaleString(),
    },
    {
      key: 'lastLoginAt',
      header: 'Last login',
      render: (r) => (r.lastLoginAt ? new Date(r.lastLoginAt).toLocaleString() : '—'),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Students"
        description="Open public registrations. Students can log in immediately; course materials unlock only after verified payment."
      />
      {error ? <p className="mb-3 text-sm text-red-300">{error}</p> : null}
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search students…"
        className="mb-4 sm:max-w-sm"
      />
      <DataTable columns={columns} rows={filtered} rowKey={(r) => r.id} tone="dark" />
    </div>
  );
}
