import { useCallback, useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { SearchInput } from '@/components/ui/SearchInput';
import { DataTable, StatusBadge, type DataColumn } from '@/components/ui/DataTable';
import {
  fetchAdminPayments,
  fetchRevenueSummary,
  formatKes,
  rejectAdminPayment,
  verifyAdminPayment,
  type AdminPaymentDto,
} from '@/services/billing';

export function PaymentsPage() {
  const [rows, setRows] = useState<AdminPaymentDto[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | AdminPaymentDto['status']>('all');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [revenue, setRevenue] = useState<string>('—');
  const [mode, setMode] = useState('test');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [payments, summary] = await Promise.all([
      fetchAdminPayments(),
      fetchRevenueSummary(),
    ]);
    setRows(payments);
    setRevenue(formatKes(summary.revenueKes));
    setMode(summary.mpesaMode);
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        await load();
      } catch (err) {
        setError(
          isAxiosError(err)
            ? (err.response?.data?.message as string) || 'Failed to load payments'
            : 'Failed to load payments',
        );
      }
    })();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((p) => {
      const matchesStatus = status === 'all' || p.status === status;
      const matchesQuery =
        !q ||
        p.student?.fullName.toLowerCase().includes(q) ||
        p.student?.email.toLowerCase().includes(q) ||
        p.course?.title.toLowerCase().includes(q) ||
        (p.transactionReference ?? '').toLowerCase().includes(q) ||
        (p.mpesaReceiptNumber ?? '').toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [rows, query, status]);

  async function onVerify(payment: AdminPaymentDto) {
    const reference = window.prompt(
      'Re-enter the M-Pesa transaction reference from the statement (required):',
      payment.transactionReference ?? '',
    );
    if (!reference || reference.trim().length < 5) return;
    const amountRaw = window.prompt(
      `Confirm the amount in KSh to grant access (expected ${payment.amount}):`,
      String(payment.amount),
    );
    const amountKes = Number(amountRaw);
    if (!Number.isInteger(amountKes) || amountKes < 1) return;
    const grant = window.confirm(
      `Verify payment ${payment.id.slice(-8)} for ${payment.student?.email ?? 'this student'} and grant course access? This cannot be undone from this screen.`,
    );
    if (!grant) return;
    setError(null);
    setNotice(null);
    setBusyId(payment.id);
    try {
      await verifyAdminPayment(payment.id, {
        note: 'Verified against M-Pesa statement',
        transactionReference: reference.trim(),
        amountKes,
      });
      setNotice(`Payment ${payment.id.slice(-8)} verified — subscription activated.`);
      await load();
    } catch (err) {
      setError(
        isAxiosError(err)
          ? (err.response?.data?.message as string) || 'Verification failed'
          : 'Verification failed',
      );
    } finally {
      setBusyId(null);
    }
  }

  async function onReject(payment: AdminPaymentDto) {
    const reason = window.prompt('Rejection reason (required):', 'Could not verify M-Pesa reference');
    if (!reason || reason.trim().length < 3) return;
    setError(null);
    setNotice(null);
    setBusyId(payment.id);
    try {
      await rejectAdminPayment(payment.id, reason.trim());
      setNotice(`Payment ${payment.id.slice(-8)} rejected.`);
      await load();
    } catch (err) {
      setError(
        isAxiosError(err)
          ? (err.response?.data?.message as string) || 'Rejection failed'
          : 'Rejection failed',
      );
    } finally {
      setBusyId(null);
    }
  }

  const columns: DataColumn<AdminPaymentDto>[] = [
    { key: 'id', header: 'Ref', render: (r) => r.id.slice(-8) },
    {
      key: 'student',
      header: 'Student',
      render: (r) => (
        <div>
          <p>{r.student?.fullName ?? '—'}</p>
          <p className="text-xs text-white/45">{r.student?.email}</p>
        </div>
      ),
    },
    {
      key: 'course',
      header: 'Course(s)',
      render: (r) =>
        r.courses?.length
          ? r.courses.map((c) => c.title).join(', ')
          : r.course?.title ?? '—',
    },
    { key: 'amount', header: 'Amount', render: (r) => formatKes(r.amount) },
    {
      key: 'txn',
      header: 'M-Pesa ref',
      render: (r) => r.transactionReference || r.mpesaReceiptNumber || '—',
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'mode',
      header: 'Mode',
      render: (r) => `${r.mode}${r.verificationMethod ? `/${r.verificationMethod}` : ''}`,
    },
    {
      key: 'date',
      header: 'Date',
      render: (r) => new Date(r.createdAt).toLocaleString(),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        r.status === 'pending' ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busyId === r.id || !r.transactionReference}
              title={
                !r.transactionReference
                  ? 'Student must submit a transaction reference first'
                  : 'Verify and activate subscription'
              }
              onClick={() => void onVerify(r)}
              className="rounded-md bg-emerald-600/90 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-40"
            >
              Verify
            </button>
            <button
              type="button"
              disabled={busyId === r.id}
              onClick={() => void onReject(r)}
              className="rounded-md border border-red-400/40 px-2.5 py-1 text-xs font-semibold text-red-200 disabled:opacity-40"
            >
              Reject
            </button>
          </div>
        ) : (
          <span className="text-xs text-white/40">—</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Payments"
        description={`Manual M-Pesa verification and ledger. Revenue (successful): ${revenue}. Mode: ${mode}.`}
      />
      <DemoBanner tone="dark">
        Manual verification is active when Daraja credentials are not configured. Never trust
        frontend “payment success” claims — only verify against an M-Pesa transaction reference or
        official Daraja callback.
      </DemoBanner>
      {error ? <p className="mb-3 text-sm text-red-300">{error}</p> : null}
      {notice ? <p className="mb-3 text-sm text-emerald-300">{notice}</p> : null}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search student, course, M-Pesa ref…"
          className="sm:max-w-sm"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
          className="rounded-md border border-white/10 bg-[#0f172a] px-3 py-2.5 text-sm text-white outline-none"
        >
          <option value="all">All statuses</option>
          <option value="success">Success</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>
      <DataTable columns={columns} rows={filtered} rowKey={(r) => r.id} tone="dark" />
    </div>
  );
}
