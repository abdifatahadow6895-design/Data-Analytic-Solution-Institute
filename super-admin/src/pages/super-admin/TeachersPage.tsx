import { useCallback, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import api from '@/services/api';

interface TeacherApplication {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  status: string;
  qualifications: string;
  teachingExperience: string;
  specialization: string;
  rejectionReason: string;
}

export function TeachersPage() {
  const [rows, setRows] = useState<TeacherApplication[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await api.get('/super-admin/teachers');
    setRows((res.data?.data?.applications as TeacherApplication[]) ?? []);
  }, []);

  useEffect(() => {
    void load().catch((err) => {
      setError(isAxiosError(err) ? (err.response?.data?.message as string) || 'Could not load applications' : 'Could not load applications');
    });
  }, [load]);

  async function review(id: string, decision: 'approve' | 'reject') {
    setError(null);
    setNote(null);
    const reason = decision === 'reject' ? window.prompt('Rejection reason') : undefined;
    if (decision === 'reject' && !reason) return;
    if (!window.confirm(decision === 'approve' ? 'Approve this teacher?' : 'Reject this application?')) return;
    try {
      await api.post(`/super-admin/teachers/${id}/${decision}`, {
        confirm: true,
        ...(reason ? { reason } : {}),
      });
      setNote(decision === 'approve' ? 'Teacher approved. They can now sign in.' : 'Application rejected.');
      await load();
    } catch (err) {
      setNote(null);
      setError(isAxiosError(err) ? (err.response?.data?.message as string) || 'The decision was not saved' : 'The decision was not saved');
    }
  }

  return (
    <div>
      <PageHeader
        title="Teacher applications"
        description="Pending applications cannot use the teacher portal. Approval uses the password the applicant chose."
      />
      {error ? <p className="mb-3 text-sm text-red-300">{error}</p> : null}
      {note ? <p className="mb-3 text-sm text-emerald-300">{note}</p> : null}
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded-lg border border-white/10 px-4 py-3 text-sm text-white">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{row.fullName}</p>
                <p className="text-white/60">{row.email} {row.phoneNumber ? `· ${row.phoneNumber}` : ''}</p>
                <p className="mt-1 text-white/80">Status: {row.status}</p>
                <p className="mt-1 text-white/70">{row.specialization}</p>
                <p className="text-white/60">{row.qualifications}</p>
                {row.rejectionReason ? <p className="text-amber-200">Reason: {row.rejectionReason}</p> : null}
              </div>
              {row.status === 'pending' ? (
                <div className="flex gap-2">
                  <button type="button" onClick={() => void review(row.id, 'approve')} className="rounded-md bg-emerald-700 px-3 py-2 text-xs font-semibold">Approve</button>
                  <button type="button" onClick={() => void review(row.id, 'reject')} className="rounded-md bg-red-800 px-3 py-2 text-xs font-semibold">Reject</button>
                </div>
              ) : null}
            </div>
          </li>
        ))}
        {rows.length === 0 && !error ? <p className="text-sm text-white/50">No teacher applications yet.</p> : null}
      </ul>
    </div>
  );
}
