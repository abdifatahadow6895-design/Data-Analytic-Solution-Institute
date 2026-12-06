import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { fetchNotifications } from '@/services/learning';

export function NotificationsPage() {
  const [rows, setRows] = useState<Array<{ id: string; title: string; body: string; createdAt: string; kind: string }>>([]);

  useEffect(() => {
    void fetchNotifications().then(setRows).catch(() => setRows([]));
  }, []);

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="In-platform alerts only. Email and SMS are not sent."
      />
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded-xl border border-navy/8 bg-white p-4">
            <p className="font-semibold text-navy">{row.title}</p>
            <p className="text-sm text-navy/60">{row.body}</p>
            <p className="mt-1 text-xs text-navy/40">{new Date(row.createdAt).toLocaleString()}</p>
          </li>
        ))}
        {rows.length === 0 ? <p className="text-sm text-navy/50">No notifications yet.</p> : null}
      </ul>
    </div>
  );
}
