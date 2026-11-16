import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { SearchInput } from '@/components/ui/SearchInput';
import { DataTable, StatusBadge, type DataColumn } from '@/components/ui/DataTable';
import { DEMO_AUDIT } from '@/data/demoPlatform';

type AuditRow = (typeof DEMO_AUDIT)[number];

export function AuditLogsPage() {
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_AUDIT.filter(
      (l) =>
        !q ||
        l.action.toLowerCase().includes(q) ||
        l.actor.toLowerCase().includes(q),
    );
  }, [query]);

  const columns: DataColumn<AuditRow>[] = [
    { key: 'action', header: 'Action', render: (r) => <span className="font-medium text-navy">{r.action}</span> },
    { key: 'actor', header: 'Actor', render: (r) => r.actor },
    {
      key: 'success',
      header: 'Result',
      render: (r) => <StatusBadge status={r.success ? 'success' : 'failed'} />,
    },
    { key: 'at', header: 'When', render: (r) => r.at },
  ];

  return (
    <div>
      <PageHeader
        title="Audit logs"
        description="Immutable administrative and security audit trail across the platform."
      />
      <DemoBanner>
        Sample audit events for demonstration. Live audit documents are written by the API when
        authentication events occur against a working database.
      </DemoBanner>
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search audit events…"
        className="mb-4 sm:max-w-sm"
      />
      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} />
    </div>
  );
}
