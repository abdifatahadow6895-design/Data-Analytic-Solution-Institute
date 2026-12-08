import { useCallback, useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { SearchInput } from '@/components/ui/SearchInput';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import {
  fetchAdminCourses,
  fetchPackageSettings,
  formatKes,
  updateAdminCoursePricing,
  updatePackageSettings,
  type AdminCourseDto,
} from '@/services/billing';

export function CoursesPage() {
  const [rows, setRows] = useState<AdminCourseDto[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [packagePrice, setPackagePrice] = useState('5000');
  const [titleDraft, setTitleDraft] = useState('');
  const [descriptionDraft, setDescriptionDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState<'draft' | 'published' | 'archived'>('published');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const courses = await fetchAdminCourses();
    setRows(courses);
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        await load();
        const settings = await fetchPackageSettings();
        setPackagePrice(String(settings.packagePriceKes));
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
    setTitleDraft(course.title);
    setDescriptionDraft(course.description ?? '');
    setStatusDraft(course.status as typeof statusDraft);
    setError(null);
    setNotice(null);
  }

  async function savePackage() {
    const monthlyPackagePriceKes = Number(packagePrice);
    if (!Number.isInteger(monthlyPackagePriceKes) || monthlyPackagePriceKes < 1) {
      setError('Enter the monthly package price in whole shillings.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updatePackageSettings({ monthlyPackagePriceKes });
      setNotice('Monthly package price saved. Every course selection uses this one amount.');
    } catch (err) {
      setError(isAxiosError(err) ? (err.response?.data?.message as string) || 'Could not save package price' : 'Could not save package price');
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(courseId: string) {
    setBusy(true);
    setError(null);
    try {
      await updateAdminCoursePricing(courseId, {
        pricingModel: 'monthly',
        title: titleDraft.trim() || undefined,
        description: descriptionDraft.trim(),
        status: statusDraft,
      });
      setNotice('Course updated. The monthly fee is the package price, not a separate course charge.');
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
          <div className="space-y-2">
            <input
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              className="w-full min-w-[12rem] rounded-md border border-white/15 bg-[#0f172a] px-2 py-1.5 text-sm text-white"
            />
            <textarea
              value={descriptionDraft}
              onChange={(e) => setDescriptionDraft(e.target.value)}
              rows={3}
              className="w-full min-w-[16rem] rounded-md border border-white/15 bg-[#0f172a] px-2 py-1.5 text-xs text-white"
            />
          </div>
        ) : (
          <div>
            <p className="font-medium text-white">{row.title}</p>
            <p className="text-xs text-white/40">{row.slug}</p>
            {row.description ? <p className="mt-1 max-w-md text-xs text-white/55">{row.description}</p> : null}
          </div>
        ),
    },
    { key: 'level', header: 'Level', render: (row) => <Badge variant="muted">{row.level}</Badge> },
    {
      key: 'price',
      header: 'Fee',
      render: () => 'Included in monthly package',
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) =>
        editingId === row.id ? (
          <select
            value={statusDraft}
            onChange={(e) => setStatusDraft(e.target.value as typeof statusDraft)}
            className="rounded-md border border-white/15 bg-[#0f172a] px-2 py-1 text-xs text-white"
          >
            <option value="published">published</option>
            <option value="draft">draft</option>
            <option value="archived">archived</option>
          </select>
        ) : (
          <Badge variant={row.status === 'published' ? 'teal' : 'muted'}>{row.status}</Badge>
        ),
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
            Edit
          </button>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Course management"
        description="One monthly package covers every course a student selects. The confirmed package price is KSh 5,000."
      />
      <form
        className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-white/10 bg-[#0f172a] p-4"
        onSubmit={(event) => {
          event.preventDefault();
          void savePackage();
        }}
      >
        <label className="text-sm text-white">
          Monthly package price (KSh)
          <input
            type="number"
            min={1}
            step={1}
            value={packagePrice}
            onChange={(event) => setPackagePrice(event.target.value)}
            className="mt-1 block w-40 rounded-md border border-white/15 bg-[#111827] px-2 py-1.5"
          />
        </label>
        <button type="submit" disabled={busy} className="rounded-md bg-violet-500 px-3 py-2 text-sm font-semibold text-white">
          Save package price
        </button>
        <p className="text-xs text-white/60">Current displayed amount: {formatKes(Number(packagePrice) || 0)} / month, for one course or all six.</p>
      </form>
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