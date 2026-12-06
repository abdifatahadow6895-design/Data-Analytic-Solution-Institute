import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { fetchMyCertificates } from '@/services/learning';

export function CertificatesPage() {
  const [rows, setRows] = useState<Array<{ id: string; verificationCode: string; issuedAt: string; course: string }>>([]);

  useEffect(() => {
    void fetchMyCertificates().then(setRows).catch(() => setRows([]));
  }, []);

  return (
    <div>
      <PageHeader
        title="Certificates"
        description="Certificates are issued by Super Admin after lessons, assignments and quizzes are complete. Students cannot generate them."
      />
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded-xl border border-navy/8 bg-white p-4">
            <p className="font-semibold text-navy">{row.course}</p>
            <p className="text-sm text-navy/60">Verification ID {row.verificationCode}</p>
            <p className="text-xs text-navy/45">{new Date(row.issuedAt).toLocaleString()}</p>
          </li>
        ))}
        {rows.length === 0 ? <p className="text-sm text-navy/50">No certificates issued yet.</p> : null}
      </ul>
    </div>
  );
}
