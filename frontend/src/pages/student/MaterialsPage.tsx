import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { fetchStudentBillingDashboard } from '@/services/billing';
import { fetchMaterials, type MaterialDto } from '@/services/learning';
import api from '@/services/api';

export function MaterialsPage() {
  const [rows, setRows] = useState<MaterialDto[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const dash = await fetchStudentBillingDashboard();
        const open = dash.courses.filter((item) => item.access.allowed);
        const locked = dash.courses.filter((item) => !item.access.allowed);
        const lists = await Promise.all(open.map((item) => fetchMaterials(item.course.id)));
        setRows(lists.flat());
        if (open.length === 0) {
          setMessage(locked[0]?.access.reason || 'No active course access. Renew or complete payment verification.');
        }
      } catch (err) {
        setMessage(isAxiosError(err) ? (err.response?.data?.message as string) : 'Could not load materials');
      }
    })();
  }, []);

  async function download(id: string, name: string) {
    const res = await api.get(`/learning/materials/${id}/file`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        title="PDF learning materials"
        description="Published PDFs for courses with active monthly access or preserved one-time access."
      />
      {message ? <p className="mb-4 text-sm text-amber-800">{message}</p> : null}
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded-xl border border-navy/8 bg-white px-4 py-4">
            <p className="font-semibold text-navy">{row.title}</p>
            <p className="text-sm text-navy/60">{row.topic} · {row.description}</p>
            <p className="mt-1 text-xs text-navy/45">
              {row.originalName} · {Math.ceil(row.sizeBytes / 1024)} KB · {new Date(row.uploadedAt).toLocaleString()}
            </p>
            <button
              type="button"
              className="mt-3 text-sm font-semibold text-royal"
              onClick={() => void download(row.id, row.originalName)}
            >
              Download
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
