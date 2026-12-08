import { useCallback, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import api from '@/services/api';
import { fetchAdminCourses, type AdminCourseDto } from '@/services/billing';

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
  const [courses, setCourses] = useState<AdminCourseDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [teachers, catalogue] = await Promise.all([
      api.get('/super-admin/teachers'),
      fetchAdminCourses(),
    ]);
    setRows((teachers.data?.data?.applications as TeacherApplication[]) ?? []);
    setCourses(catalogue);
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

  async function setStatus(id: string, status: 'active' | 'suspended') {
    if (!window.confirm(status === 'suspended' ? 'Suspend this teacher?' : 'Reactivate this teacher?')) return;
    await api.patch(`/super-admin/users/${id}/status`, { status, confirm: true });
    setNote(status === 'suspended' ? 'Teacher suspended.' : 'Teacher reactivated.');
    await load();
  }

  async function assign(courseId: string, teacherId: string, assigned: boolean) {
    const course = courses.find((item) => item.id === courseId);
    const current = new Set(course?.teacherIds ?? []);
    if (assigned) current.add(teacherId);
    else current.delete(teacherId);
    await api.patch(`/super-admin/courses/${courseId}/teachers`, {
      teacherIds: [...current],
      confirm: true,
    });
    setNote('Course assignment saved.');
    await load();
  }

  return (
    <div>
      <PageHeader
        title="Teachers"
        description="Review applications, approve or reject them, assign approved teachers to courses, and suspend accounts when needed."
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
                <p className="text-white/60">{row.teachingExperience}</p>
                {row.rejectionReason ? <p className="text-amber-200">Reason: {row.rejectionReason}</p> : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {row.status === 'pending' ? (
                  <>
                    <button type="button" onClick={() => void review(row.id, 'approve')} className="rounded-md bg-emerald-700 px-3 py-2 text-xs font-semibold">Approve</button>
                    <button type="button" onClick={() => void review(row.id, 'reject')} className="rounded-md bg-red-800 px-3 py-2 text-xs font-semibold">Reject</button>
                  </>
                ) : null}
                {row.status === 'active' ? (
                  <button type="button" onClick={() => void setStatus(row.id, 'suspended')} className="rounded-md bg-red-800 px-3 py-2 text-xs font-semibold">Suspend</button>
                ) : null}
                {row.status === 'suspended' ? (
                  <button type="button" onClick={() => void setStatus(row.id, 'active')} className="rounded-md bg-emerald-700 px-3 py-2 text-xs font-semibold">Reactivate</button>
                ) : null}
              </div>
            </div>
            {row.status === 'active' ? (
              <fieldset className="mt-3 rounded-md border border-white/10 p-3">
                <legend className="px-1 text-xs uppercase tracking-wide text-white/50">Assigned courses</legend>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {courses.map((course) => {
                    const checked = (course.teacherIds ?? []).includes(row.id);
                    return (
                      <li key={course.id}>
                        <label className="flex items-center gap-2 text-xs">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) => void assign(course.id, row.id, event.target.checked)}
                          />
                          {course.title}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
