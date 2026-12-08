import { useEffect, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import api from '@/services/api';

interface AdministratorRow {
  id: string;
  fullName: string;
  email: string;
  status: string;
}

export function RolesPermissionsPage() {
  const [rows, setRows] = useState<AdministratorRow[]>([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function load() {
    const res = await api.get('/super-admin/administrators');
    setRows((res.data?.data?.administrators as AdministratorRow[]) ?? []);
  }

  useEffect(() => {
    void load().catch((err) => {
      setError(isAxiosError(err) ? (err.response?.data?.message as string) || 'Could not load administrators' : 'Could not load administrators');
    });
  }, []);

  async function onInvite(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNote(null);
    if (!confirm) {
      setError('Confirm that you are inviting a Super Admin.');
      return;
    }
    try {
      await api.post('/super-admin/administrators', {
        fullName,
        email,
        password,
        confirm: true,
      });
      setNote('Super Admin invited. Share the password privately; it is not stored in plaintext.');
      setFullName('');
      setEmail('');
      setPassword('');
      setConfirm(false);
      await load();
    } catch (err) {
      setError(isAxiosError(err) ? (err.response?.data?.message as string) || 'Invitation failed' : 'Invitation failed');
    }
  }

  return (
    <div>
      <PageHeader
        title="Administrators"
        description="Only an existing Super Admin can invite another Super Admin. Public registration and teacher profiles cannot create this role."
      />
      {error ? <p className="mb-3 text-sm text-red-300">{error}</p> : null}
      {note ? <p className="mb-3 text-sm text-emerald-300">{note}</p> : null}
      <ul className="mb-6 space-y-2 text-sm text-white">
        {rows.map((row) => (
          <li key={row.id} className="rounded-md border border-white/10 px-3 py-2">
            {row.fullName} · {row.email} · {row.status}
          </li>
        ))}
      </ul>
      <form onSubmit={(event) => void onInvite(event)} className="max-w-lg space-y-3 rounded-xl border border-white/10 p-4">
        <h2 className="text-sm font-semibold text-white">Invite Super Admin</h2>
        <input className="w-full rounded-md bg-[#0f172a] px-3 py-2 text-sm text-white" placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        <input className="w-full rounded-md bg-[#0f172a] px-3 py-2 text-sm text-white" placeholder="Authorized email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="w-full rounded-md bg-[#0f172a] px-3 py-2 text-sm text-white" placeholder="Temporary password" type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
        <label className="flex items-start gap-2 text-xs text-white/70">
          <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} />
          I confirm this person should receive Super Admin access. The password must be shared out of band.
        </label>
        <button type="submit" className="rounded-md bg-navy px-3 py-2 text-sm font-semibold text-white">Send invitation</button>
      </form>
    </div>
  );
}
