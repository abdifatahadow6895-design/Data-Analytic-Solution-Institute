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

interface StudentProfile {
  student: StudentRow;
  payments: Array<{
    id: string;
    amount: number;
    status: string;
    transactionReference?: string;
    createdAt: string;
    courseTitle?: string;
  }>;
  subscriptions: Array<{
    id: string;
    status: string;
    billingType?: string;
    startsAt: string;
    expiresAt: string;
    courseTitle?: string;
  }>;
}

export function StudentsPage() {
  const [rows, setRows] = useState<StudentRow[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);

  async function load() {
    const res = await api.get('/payments/manage/students');
    setRows((res.data?.data?.students as StudentRow[]) ?? []);
  }

  useEffect(() => {
    void load().catch((err) => {
      setError(
        isAxiosError(err)
          ? (err.response?.data?.message as string) || 'Failed to load students'
          : 'Failed to load students',
      );
    });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (s) =>
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.phoneNumber ?? '').includes(q),
    );
  }, [rows, query]);

  async function openProfile(id: string) {
    setError(null);
    const res = await api.get(`/super-admin/students/${id}`);
    setProfile(res.data.data as StudentProfile);
  }

  async function setStatus(id: string, status: 'active' | 'suspended') {
    if (!window.confirm(status === 'suspended' ? 'Suspend this account?' : 'Reactivate this account?')) return;
    await api.patch(`/super-admin/users/${id}/status`, { status, confirm: true });
    setNote(status === 'suspended' ? 'Student suspended.' : 'Student reactivated.');
    await load();
    if (profile?.student.id === id) await openProfile(id);
  }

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
      key: 'actions',
      header: '',
      render: (r) => (
        <button type="button" className="text-xs font-semibold text-cyan-300" onClick={() => void openProfile(r.id)}>
          View
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Students"
        description="Search student accounts, review selected courses and payments, and suspend or reactivate access. Course materials stay locked until payment is verified."
      />
      {error ? <p className="mb-3 text-sm text-red-300">{error}</p> : null}
      {note ? <p className="mb-3 text-sm text-emerald-300">{note}</p> : null}
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search students…"
        className="mb-4 sm:max-w-sm"
      />
      <DataTable columns={columns} rows={filtered} rowKey={(r) => r.id} tone="dark" />

      {profile ? (
        <section className="mt-6 rounded-xl border border-white/10 bg-[#0f172a] p-5 text-sm text-white">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{profile.student.fullName}</h2>
              <p className="text-white/60">{profile.student.email}</p>
              <p className="text-white/60">{profile.student.phoneNumber || 'No phone'}</p>
            </div>
            <div className="flex gap-2">
              {profile.student.status === 'active' ? (
                <button type="button" className="rounded-md bg-red-800 px-3 py-2 text-xs font-semibold" onClick={() => void setStatus(profile.student.id, 'suspended')}>
                  Suspend
                </button>
              ) : (
                <button type="button" className="rounded-md bg-emerald-700 px-3 py-2 text-xs font-semibold" onClick={() => void setStatus(profile.student.id, 'active')}>
                  Reactivate
                </button>
              )}
            </div>
          </div>
          <h3 className="mt-4 font-semibold">Courses and expiry</h3>
          <ul className="mt-2 space-y-1 text-white/80">
            {profile.subscriptions.length === 0 ? <li>No subscriptions yet.</li> : null}
            {profile.subscriptions.map((row) => (
              <li key={row.id}>
                {row.courseTitle || 'Course'} · {row.status} · expires {new Date(row.expiresAt).toLocaleDateString()}
              </li>
            ))}
          </ul>
          <h3 className="mt-4 font-semibold">Payment history</h3>
          <ul className="mt-2 space-y-1 text-white/80">
            {profile.payments.length === 0 ? <li>No payments yet.</li> : null}
            {profile.payments.map((row) => (
              <li key={row.id}>
                {row.status} · KES {row.amount} · {row.transactionReference || 'no reference'} · {row.courseTitle || ''}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
