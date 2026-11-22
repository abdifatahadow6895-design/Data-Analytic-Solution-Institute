import { useCallback, useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { SearchInput } from '@/components/ui/SearchInput';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import {
  fetchAdminCourses,
  formatKes,
  updateAdminCoursePricing,
  type AdminCourseDto,
} from '@/services/billing';

export function CoursesPage() {
  const [rows, setRows] = useState<AdminCourseDto[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');
  const [titleDraft, setTitleDraft] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const courses = await fetchAdminCourses();
    setRows(courses);
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        await load();
      } catch (err) {
        setError(
          isAxiosError(err)
            ? (err.response?.data?.message as string) || 'Failed to load courses'
            : 'Failed to load courses',
        );
      }
    })();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (c) =>
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.level.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q),
    );
  }, [rows, query]);

  function startEdit(course: AdminCourseDto) {
    setEditingId(course.id);
    setPriceDraft(String(course.monthlyPriceKes));
    setTitleDraft(course.title);
    setError(null);
    setNotice(null);
  }

  async function saveEdit(courseId: string) {
    const monthlyPriceKes = Number(priceDraft);
    if (!Number.isFinite(monthlyPriceKes) || monthlyPriceKes < 0) {
      setError('Enter a valid monthly price in KES');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateAdminCoursePricing(courseId, {
        monthlyPriceKes: Math.round(monthlyPriceKes),
        title: titleDraft.trim() || undefined,
      });
      setNotice('Course pricing updated. Public register/pay and student catalogue use this price.');
      setEditingId(null);
      await load();
    } catch (err) {
      setError(
        isAxiosError(err)
          ? (err.response?.data?.message as string) || 'Could not update course'
          : 'Could not update course',
      );
    } finally {
      setBusy(false);
    }
  }

  const columns: DataColumn<AdminCourseDto>[] = [
    {
      key: 'title',
      header: 'Course',
      render: (row) =>
        editingId === row.id ? (
          <input
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            className="w-full min-w-[12rem] rounded-md border border-white/15 bg-[#0f172a] px-2 py-1.5 text-sm text-white"
          />
        ) : (
          <div>
            <p className="font-medium text-white">{row.title}</p>
            <p className="text-xs text-white/40">{row.slug}</p>
          </div>
        ),
    },
    { key: 'level', header: 'Level', render: (row) => <Badge variant="muted">{row.level}</Badge> },
    {
      key: 'price',
      header: 'Monthly price',
      render: (row) =>
        editingId === row.id ? (
          <input
            type="number"
            min={0}
            step={100}
            value={priceDraft}
            onChange={(e) => setPriceDraft(e.target.value)}
            className="w-28 rounded-md border border-white/15 bg-[#0f172a] px-2 py-1.5 text-sm text-white"
          />
        ) : (
          formatKes(row.monthlyPriceKes)
        ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={row.status === 'published' ? 'teal' : 'muted'}>{row.status}</Badge>,
    },
    { key: 'duration', header: 'Duration', render: (row) => row.duration },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) =>
        editingId === row.id ? (
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void saveEdit(row.id)}
              className="rounded-md bg-royal px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50"
            >
              Save
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setEditingId(null)}
              className="rounded-md border border-white/20 px-2.5 py-1 text-xs font-semibold text-white/80"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => startEdit(row)}
            className="rounded-md border border-white/20 px-2.5 py-1 text-xs font-semibold text-white/90 hover:bg-white/5"
          >
            Edit price
          </button>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Course management"
        description="Configure course names and monthly subscription prices. Prices are stored in the shared backend — not hardcoded in the public site."
      />
      <DemoBanner>
        Placeholder prices (e.g. Standard ~KSh 2,000, Advanced/Python ~KSh 3,000) can be changed here
        anytime. Each course has an independent monthly subscription.
      </DemoBanner>
      {error ? <p className="mb-3 text-sm text-red-300">{error}</p> : null}
      {notice ? <p className="mb-3 text-sm text-emerald-300">{notice}</p> : null}
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search courses…"
        className="mb-4 sm:max-w-sm"
      />
      <DataTable columns={columns} rows={filtered} rowKey={(r) => r.id} tone="dark" />
    </div>
  );
}
