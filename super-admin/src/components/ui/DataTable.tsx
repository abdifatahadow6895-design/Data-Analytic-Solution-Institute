import { Badge } from '@/components/ui/Badge';

export interface DataColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: DataColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyMessage?: string;
  tone?: 'light' | 'dark';
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  emptyMessage = 'No matching records.',
  tone = 'light',
}: DataTableProps<T>) {
  const dark = tone === 'dark';

  if (rows.length === 0) {
    return (
      <div
        className={`rounded-xl border border-dashed px-6 py-12 text-center text-sm ${
          dark
            ? 'border-white/15 bg-[#111827] text-slate-400'
            : 'border-navy/15 bg-white text-navy/55'
        }`}
      >
        {emptyMessage}
      </div>
    );
  }

  return (
    <div
      className={`overflow-x-auto rounded-xl border shadow-sm ${
        dark
          ? 'border-white/8 bg-[#0f172a] shadow-black/20'
          : 'border-navy/8 bg-white shadow-navy/5'
      }`}
    >
      <table className="min-w-full text-left text-sm">
        <thead
          className={`border-b text-xs font-semibold uppercase tracking-wide ${
            dark
              ? 'border-white/8 bg-[#111827] text-slate-400'
              : 'border-navy/8 bg-light-grey/80 text-navy/50'
          }`}
        >
          <tr>
            {columns.map((col) => (
              <th key={col.key} className={`px-4 py-3 ${col.className ?? ''}`}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              className={`border-b last:border-0 ${
                dark
                  ? 'border-white/5 hover:bg-white/5'
                  : 'border-navy/5 hover:bg-light-grey/50'
              }`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-4 py-3 ${dark ? 'text-slate-300' : 'text-navy/80'} ${col.className ?? ''}`}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const variant =
    status === 'active' || status === 'success' || status === 'healthy'
      ? 'teal'
      : status === 'pending' || status === 'scheduled'
        ? 'warning'
        : status === 'suspended' || status === 'failed' || status === 'expired' || status === 'rejected'
          ? 'navy'
          : 'muted';
  return <Badge variant={variant}>{status}</Badge>;
}
