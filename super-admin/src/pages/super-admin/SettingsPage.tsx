import { useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';

export function SettingsPage() {
  const [maintenance, setMaintenance] = useState(false);
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [note, setNote] = useState<string | null>(null);

  return (
    <div>
      <PageHeader
        title="System settings"
        description="Global configuration reserved for Super Admin."
      />
      <DemoBanner>
        Toggles below are interactive for demonstration. Values are not written to the server in
        this build.
      </DemoBanner>

      <div className="max-w-xl space-y-4 rounded-xl border border-navy/8 bg-white p-6">
        <label className="flex items-center justify-between gap-4 border-b border-navy/5 pb-4">
          <div>
            <p className="text-sm font-semibold text-navy">Public registration</p>
            <p className="mt-0.5 text-xs text-navy/50">Allow new student accounts via /auth/register</p>
          </div>
          <input
            type="checkbox"
            checked={registrationOpen}
            onChange={(e) => setRegistrationOpen(e.target.checked)}
            className="h-4 w-4 accent-royal"
          />
        </label>

        <label className="flex items-center justify-between gap-4 border-b border-navy/5 pb-4">
          <div>
            <p className="text-sm font-semibold text-navy">Maintenance mode</p>
            <p className="mt-0.5 text-xs text-navy/50">Show a maintenance notice on public pages</p>
          </div>
          <input
            type="checkbox"
            checked={maintenance}
            onChange={(e) => setMaintenance(e.target.checked)}
            className="h-4 w-4 accent-royal"
          />
        </label>

        <button
          type="button"
          onClick={() =>
            setNote(
              `Demo save: registration=${registrationOpen ? 'open' : 'closed'}, maintenance=${maintenance ? 'on' : 'off'}. Not persisted.`,
            )
          }
          className="rounded-md bg-navy px-4 py-2.5 text-sm font-semibold text-white"
        >
          Save settings (demo)
        </button>
        {note ? <p className="text-sm text-amber-800">{note}</p> : null}
      </div>
    </div>
  );
}
