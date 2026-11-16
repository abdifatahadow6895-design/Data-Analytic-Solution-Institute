import { useCallback, useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { Pencil, Plus, Trash2, Video, XCircle } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import {
  cancelLiveSession,
  createCourse,
  createLiveSession,
  deleteLiveSession,
  fetchLiveSessionFormOptions,
  fetchLiveSessions,
  formatSessionWindow,
  isoToLocalInput,
  localInputToIso,
  platformLabel,
  updateLiveSession,
  type LiveSessionDto,
  type LiveSessionFormOptions,
  type LiveSessionInput,
  type MeetingPlatform,
  type SessionPhase,
} from '@/services/liveSessions';

const emptyForm: LiveSessionInput = {
  title: '',
  courseId: '',
  teacherId: '',
  description: '',
  startsAt: '',
  endsAt: '',
  platform: 'google_meet',
  meetingUrl: '',
};

function phaseBadge(phase: SessionPhase) {
  if (phase === 'live') return <Badge variant="teal">Live</Badge>;
  if (phase === 'upcoming') return <Badge variant="navy">Upcoming</Badge>;
  if (phase === 'cancelled') return <Badge variant="warning">Cancelled</Badge>;
  return <Badge variant="muted">Completed</Badge>;
}

function apiMessage(err: unknown, fallback: string): string {
  if (isAxiosError(err)) {
    return (err.response?.data?.message as string | undefined) || fallback;
  }
  return fallback;
}

export function LiveSessionsPage() {
  const [sessions, setSessions] = useState<LiveSessionDto[]>([]);
  const [options, setOptions] = useState<LiveSessionFormOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LiveSessionInput>(emptyForm);
  const [newCourseTitle, setNewCourseTitle] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sessionList, formOptions] = await Promise.all([
        fetchLiveSessions(),
        fetchLiveSessionFormOptions(),
      ]);
      setSessions(sessionList);
      setOptions(formOptions);
    } catch (err) {
      setError(apiMessage(err, 'Failed to load live sessions'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const scheduled = useMemo(
    () => sessions.filter((s) => s.status !== 'cancelled'),
    [sessions],
  );

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
    setNotice(null);
  }

  function openEdit(session: LiveSessionDto) {
    setEditingId(session.id);
    setForm({
      title: session.title,
      courseId: session.course?.id ?? '',
      teacherId: session.teacher?.id ?? '',
      description: session.description,
      startsAt: isoToLocalInput(session.startsAt),
      endsAt: isoToLocalInput(session.endsAt),
      platform: session.platform,
      meetingUrl: session.meetingUrl ?? '',
    });
    setFormOpen(true);
    setNotice(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const payload: LiveSessionInput = {
        ...form,
        startsAt: localInputToIso(form.startsAt),
        endsAt: localInputToIso(form.endsAt),
      };
      if (editingId) {
        await updateLiveSession(editingId, payload);
        setNotice('Live session updated.');
      } else {
        await createLiveSession(payload);
        setNotice('Live session created.');
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      setNotice(apiMessage(err, 'Unable to save live session'));
    } finally {
      setSaving(false);
    }
  }

  async function handleCancel(id: string) {
    if (!window.confirm('Cancel this live session? Students will no longer be able to join.')) {
      return;
    }
    try {
      await cancelLiveSession(id);
      setNotice('Session cancelled.');
      await load();
    } catch (err) {
      setNotice(apiMessage(err, 'Unable to cancel session'));
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Permanently delete this live session?')) {
      return;
    }
    try {
      await deleteLiveSession(id);
      setNotice('Session deleted.');
      await load();
    } catch (err) {
      setNotice(apiMessage(err, 'Unable to delete session'));
    }
  }

  async function handleQuickCourse() {
    if (!newCourseTitle.trim()) return;
    try {
      await createCourse({ title: newCourseTitle.trim() });
      setNewCourseTitle('');
      setNotice('Course created. It is now available in the form.');
      const formOptions = await fetchLiveSessionFormOptions();
      setOptions(formOptions);
    } catch (err) {
      setNotice(apiMessage(err, 'Unable to create course'));
    }
  }

  const fieldClass =
    'mt-1 w-full rounded-lg border border-white/10 bg-[#0b1220] px-3 py-2 text-sm text-white outline-none ring-violet-500/40 focus:ring-2';
  const labelClass = 'text-xs font-medium uppercase tracking-wide text-slate-400';

  return (
    <div>
      <PageHeader
        tone="dark"
        title="Live Sessions"
        description="Create and manage institute live sessions with Meet, Zoom or Teams joining links."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-900/30"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Create Live Session
          </button>
        }
      />

      {notice ? (
        <p className="mb-4 rounded-lg border border-white/10 bg-[#0f172a] px-3 py-2 text-sm text-slate-300">
          {notice}
        </p>
      ) : null}

      {formOpen ? (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="mb-8 rounded-2xl border border-white/10 bg-[#0f172a] p-5"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">
              {editingId ? 'Edit Live Session' : 'Create Live Session'}
            </h2>
            <button
              type="button"
              className="text-sm text-slate-400 hover:text-white"
              onClick={() => setFormOpen(false)}
            >
              Close
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block md:col-span-2">
              <span className={labelClass}>Session title</span>
              <input
                required
                className={fieldClass}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </label>

            <label className="block">
              <span className={labelClass}>Course</span>
              <select
                required
                className={fieldClass}
                value={form.courseId}
                onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))}
              >
                <option value="">Select course</option>
                {options?.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className={labelClass}>Assigned teacher</span>
              <select
                required
                className={fieldClass}
                value={form.teacherId}
                onChange={(e) => setForm((f) => ({ ...f, teacherId: e.target.value }))}
              >
                <option value="">Select teacher</option>
                {options?.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.email})
                  </option>
                ))}
              </select>
            </label>

            <label className="block md:col-span-2">
              <span className={labelClass}>Session description</span>
              <textarea
                required
                rows={3}
                className={fieldClass}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </label>

            <label className="block">
              <span className={labelClass}>Starting time</span>
              <input
                required
                type="datetime-local"
                className={fieldClass}
                value={form.startsAt}
                onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
              />
            </label>

            <label className="block">
              <span className={labelClass}>Ending time</span>
              <input
                required
                type="datetime-local"
                className={fieldClass}
                value={form.endsAt}
                onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
              />
            </label>

            <label className="block">
              <span className={labelClass}>Meeting platform</span>
              <select
                required
                className={fieldClass}
                value={form.platform}
                onChange={(e) =>
                  setForm((f) => ({ ...f, platform: e.target.value as MeetingPlatform }))
                }
              >
                {(options?.platforms ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className={labelClass}>Meeting joining URL</span>
              <input
                required
                type="url"
                placeholder="https://"
                className={fieldClass}
                value={form.meetingUrl}
                onChange={(e) => setForm((f) => ({ ...f, meetingUrl: e.target.value }))}
              />
            </label>
          </div>

          {options && options.courses.length === 0 ? (
            <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
              <p className="text-sm text-amber-200">
                No courses in the database yet. Create one to assign sessions.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  className={fieldClass}
                  placeholder="New course title"
                  value={newCourseTitle}
                  onChange={(e) => setNewCourseTitle(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => void handleQuickCourse()}
                  className="rounded-lg border border-white/15 px-3 py-2 text-sm text-white hover:bg-white/5"
                >
                  Add course
                </button>
              </div>
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-gradient-to-r from-violet-600 to-indigo-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create Session'}
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-white/15 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <div className="rounded-2xl border border-white/10 bg-[#0f172a] p-5">
        <div className="mb-4 flex items-center gap-2 text-white">
          <Video className="h-5 w-5 text-violet-300" aria-hidden />
          <h2 className="text-base font-semibold">Scheduled Sessions</h2>
          <span className="text-xs text-slate-500">({scheduled.length})</span>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400">Loading sessions…</p>
        ) : error ? (
          <div className="text-sm text-red-300">
            {error}{' '}
            <button type="button" className="underline" onClick={() => void load()}>
              Retry
            </button>
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-slate-400">
            No live sessions yet. Use Create Live Session to schedule the first one.
          </p>
        ) : (
          <ul className="space-y-3">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="rounded-xl border border-white/8 bg-[#0b1220] px-4 py-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-white">{session.title}</p>
                      {phaseBadge(session.phase)}
                    </div>
                    <p className="mt-1 text-sm text-slate-400">
                      {session.course?.title ?? 'Course'} · {session.teacher?.fullName ?? 'Teacher'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatSessionWindow(session.startsAt, session.endsAt)} ·{' '}
                      {platformLabel(session.platform)}
                    </p>
                    {session.meetingUrl ? (
                      <a
                        href={session.meetingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-block text-xs text-violet-300 hover:underline"
                      >
                        Open meeting URL
                      </a>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(session)}
                      className="inline-flex items-center gap-1 rounded-md border border-white/10 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/5"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden />
                      Edit
                    </button>
                    {session.status !== 'cancelled' ? (
                      <button
                        type="button"
                        onClick={() => void handleCancel(session.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 px-3 py-1.5 text-xs text-amber-200 hover:bg-amber-500/10"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden />
                        Cancel
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void handleDelete(session.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-red-500/30 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
