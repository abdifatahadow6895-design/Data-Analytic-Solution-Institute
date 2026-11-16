import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { SearchInput } from '@/components/ui/SearchInput';
import { DataTable, StatusBadge, type DataColumn } from '@/components/ui/DataTable';
import type { DemoPerson } from '@/data/demoPlatform';

interface ManagedPeoplePageProps {
  title: string;
  description: string;
  people: DemoPerson[];
  entityLabel: string;
  tone?: 'light' | 'dark';
}

export function ManagedPeoplePage({
  title,
  description,
  people,
  entityLabel,
  tone = 'light',
}: ManagedPeoplePageProps) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | DemoPerson['status']>('all');
  const dark = tone === 'dark';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return people.filter((person) => {
      const matchesStatus = status === 'all' || person.status === status;
      const matchesQuery =
        !q ||
        person.name.toLowerCase().includes(q) ||
        person.email.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [people, query, status]);

  const columns: DataColumn<DemoPerson>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (row) => (
        <span className={`font-medium ${dark ? 'text-white' : 'text-navy'}`}>{row.name}</span>
      ),
    },
    { key: 'email', header: 'Email', render: (row) => row.email },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'joined', header: 'Joined', render: (row) => row.joined },
  ];

  return (
    <div>
      <PageHeader
        title={title}
        description={description}
        tone={tone}
        actions={
          <button
            type="button"
            className={`rounded-md border px-3 py-2 text-xs font-semibold ${
              dark
                ? 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                : 'border-navy/15 bg-white text-navy hover:bg-light-grey'
            }`}
            onClick={() =>
              window.alert(
                `${entityLabel} creation will connect to management APIs in a later milestone.`,
              )
            }
          >
            Add {entityLabel.toLowerCase()}
          </button>
        }
      />
      <DemoBanner tone={tone}>
        Showing demonstration {entityLabel.toLowerCase()} records for presentation. Live directory
        APIs are not connected yet.
      </DemoBanner>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder={`Search ${entityLabel.toLowerCase()}s…`}
          className="sm:max-w-sm"
          tone={tone}
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
          className={`rounded-md border px-3 py-2.5 text-sm outline-none ${
            dark
              ? 'border-white/10 bg-[#111827] text-slate-100 focus:border-violet-400'
              : 'border-navy/15 bg-white text-navy focus:border-royal'
          }`}
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>
      <DataTable
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.id}
        emptyMessage={`No ${entityLabel.toLowerCase()}s match your filters.`}
        tone={tone}
      />
    </div>
  );
}
