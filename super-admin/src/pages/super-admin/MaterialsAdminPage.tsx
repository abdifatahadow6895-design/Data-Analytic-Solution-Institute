import { useEffect, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import api from '@/services/api';
import { fetchAdminCourses, type AdminCourseDto } from '@/services/billing';

interface MaterialRow {
  id: string;
  title: string;
  topic: string;
  description: string;
  originalName: string;
  sizeBytes: number;
  isPublished: boolean;
  uploadedAt: string;
}

export function MaterialsAdminPage() {
  const [courses, setCourses] = useState<AdminCourseDto[]>([]);
  const [courseId, setCourseId] = useState('');
  const [rows, setRows] = useState<MaterialRow[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [topic, setTopic] = useState('General');
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function load(nextCourseId = courseId) {
    if (!nextCourseId) return;
    const res = await api.get('/learning/materials', { params: { courseId: nextCourseId } });
    setRows((res.data.data.materials as MaterialRow[]) ?? []);
  }

  useEffect(() => {
    void fetchAdminCourses().then((list) => {
      setCourses(list);
      if (list[0]) {
        setCourseId(list[0].id);
        void load(list[0].id);
      }
    });
  }, []);

  async function onUpload(event: FormEvent) {
    event.preventDefault();
    if (!file || !courseId) return;
    const body = new FormData();
    body.set('courseId', courseId);
    body.set('title', title);
    body.set('description', description);
    body.set('topic', topic);
    body.set('file', file);
    try {
      await api.post('/learning/materials', body, { headers: { 'Content-Type': 'multipart/form-data' } });
      setMessage('PDF stored privately. Publish it before students can download it.');
      setTitle('');
      setDescription('');
      await load();
    } catch (err) {
      setMessage(isAxiosError(err) ? (err.response?.data?.message as string) : 'Upload failed');
    }
  }

  return (
    <div>
      <PageHeader
        title="Course PDFs"
        description="Files are stored outside the public web root and downloaded only through an authorised API."
      />
      {message ? <p className="mb-3 text-sm text-emerald-300">{message}</p> : null}
      <label className="mb-4 block text-xs text-white/60">
        Course
        <select
          className="mt-1 w-full max-w-sm rounded-md border border-white/15 bg-[#0f172a] px-2 py-2 text-sm text-white"
          value={courseId}
          onChange={(e) => {
            setCourseId(e.target.value);
            void load(e.target.value);
          }}
        >
          {courses.map((course) => (
            <option key={course.id} value={course.id}>{course.title}</option>
          ))}
        </select>
      </label>
      <form onSubmit={(e) => void onUpload(e)} className="mb-6 grid max-w-lg gap-2">
        <input className="rounded-md border border-white/15 bg-[#0f172a] px-2 py-2 text-sm text-white" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <input className="rounded-md border border-white/15 bg-[#0f172a] px-2 py-2 text-sm text-white" placeholder="Topic or lesson" value={topic} onChange={(e) => setTopic(e.target.value)} />
        <textarea className="rounded-md border border-white/15 bg-[#0f172a] px-2 py-2 text-sm text-white" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required />
        <button type="submit" className="rounded-md bg-royal px-3 py-2 text-sm font-semibold text-white">Upload PDF</button>
      </form>
      <ul className="space-y-2">
        {rows.map((row) => (
          <li key={row.id} className="rounded-lg border border-white/10 px-3 py-3 text-sm text-white">
            <p className="font-semibold">{row.title}</p>
            <p className="text-white/50">{row.topic} · {row.originalName} · {Math.ceil(row.sizeBytes / 1024)} KB · {new Date(row.uploadedAt).toLocaleString()}</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                className="rounded border border-white/20 px-2 py-1 text-xs"
                onClick={() => void api.patch(`/learning/materials/${row.id}`, { isPublished: !row.isPublished }).then(() => load())}
              >
                {row.isPublished ? 'Unpublish' : 'Publish'}
              </button>
              <label className="rounded border border-white/20 px-2 py-1 text-xs">
                Replace PDF
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const next = e.target.files?.[0];
                    if (!next) return;
                    const body = new FormData();
                    body.set('file', next);
                    void api
                      .put(`/learning/materials/${row.id}/file`, body, {
                        headers: { 'Content-Type': 'multipart/form-data' },
                      })
                      .then(() => load());
                  }}
                />
              </label>
              <button
                type="button"
                className="rounded border border-white/20 px-2 py-1 text-xs"
                onClick={() => void api.delete(`/learning/materials/${row.id}`).then(() => load())}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
