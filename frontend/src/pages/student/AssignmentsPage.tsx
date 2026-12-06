import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { fetchStudentBillingDashboard } from '@/services/billing';
import { fetchAssignments, submitAssignment, type AssignmentDto } from '@/services/learning';

export function AssignmentsPage() {
  const [rows, setRows] = useState<AssignmentDto[]>([]);
  const [text, setText] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const dash = await fetchStudentBillingDashboard();
        const open = dash.courses.filter((item) => item.access.allowed);
        const lists = await Promise.all(open.map((item) => fetchAssignments(item.course.id)));
        setRows(lists.flat());
        if (open.length === 0) setMessage('Assignments stay locked until course access is active.');
      } catch (err) {
        setMessage(isAxiosError(err) ? (err.response?.data?.message as string) : 'Could not load assignments');
      }
    })();
  }, []);

  return (
    <div>
      <PageHeader title="Assignments" description="Submit work for courses you can currently access." />
      {message ? <p className="mb-4 text-sm text-amber-800">{message}</p> : null}
      <ul className="space-y-4">
        {rows.map((row) => (
          <li key={row.id} className="rounded-xl border border-navy/8 bg-white p-4">
            <p className="font-semibold text-navy">{row.title}</p>
            <p className="text-sm text-navy/60">{row.description}</p>
            <p className="mt-1 text-xs text-navy/45">Due {new Date(row.deadline).toLocaleString()} · {row.maxMarks} marks</p>
            <textarea
              className="mt-3 w-full rounded-md border border-navy/15 p-2 text-sm"
              value={text[row.id] ?? ''}
              onChange={(e) => setText((prev) => ({ ...prev, [row.id]: e.target.value }))}
            />
            <button
              type="button"
              className="mt-2 rounded-md bg-navy px-3 py-2 text-xs font-semibold text-white"
              onClick={() =>
                void submitAssignment(row.id, text[row.id] ?? '').then(() => setMessage('Submission saved.'))
              }
            >
              Submit
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
