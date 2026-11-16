import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { SearchInput } from '@/components/ui/SearchInput';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { DEMO_COURSES, formatKes, type DemoCourse } from '@/data/demoCourses';

export function CoursesPage() {
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_COURSES.filter(
      (c) =>
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.level.toLowerCase().includes(q),
    );
  }, [query]);

  const columns: DataColumn<DemoCourse>[] = [
    {
      key: 'title',
      header: 'Course',
      render: (row) => (
        <a
          href={`${import.meta.env.VITE_PUBLIC_APP_URL ?? 'http://localhost:5173'}/courses/${row.slug}`}
          className="font-medium text-royal hover:underline"
        >
          {row.title}
        </a>
      ),
    },
    { key: 'level', header: 'Level', render: (row) => <Badge variant="muted">{row.level}</Badge> },
    {
      key: 'price',
      header: 'Monthly price',
      render: (row) => formatKes(row.monthlyPriceKes),
    },
    { key: 'duration', header: 'Duration', render: (row) => row.duration },
  ];

  return (
    <div>
      <PageHeader
        title="Course management"
        description="Govern course catalogue visibility, ownership and institutional publishing policy."
      />
      <DemoBanner>
        Course rows mirror the public demonstration catalogue. CRUD APIs are not live yet.
      </DemoBanner>
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search courses…"
        className="mb-4 sm:max-w-sm"
      />
      <DataTable columns={columns} rows={rows} rowKey={(r) => r.slug} />
    </div>
  );
}
