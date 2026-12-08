import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  fetchInstitutionSettings,
  updateInstitutionSettings,
  type InstitutionSettingsDto,
} from '@/services/billing';

const OFFICIAL_RECIPIENT = '+254715238217';

function apiMessage(err: unknown, fallback: string) {
  if (isAxiosError(err)) {
    const message = err.response?.data?.message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  return fallback;
}

function isLikelyMpesaRecipient(value: string) {
  const digits = value.replace(/\D/g, '');
  if (digits === '254715238217' || digits === '0715238217' || digits === '715238217') return true;
  if (/^2547\d{8}$/.test(digits) || /^07\d{8}$/.test(digits)) return true;
  return digits.startsWith('15') && digits.length >= 5 && digits.length <= 15;
}

export function SettingsPage() {
  const [maintenance, setMaintenance] = useState(false);
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [recipient, setRecipient] = useState('');
  const [savedRecipient, setSavedRecipient] = useState<string | null>(null);
  const [recipientState, setRecipientState] = useState('Loading');
  const [recipientNote, setRecipientNote] = useState<string | null>(null);
  const [recipientError, setRecipientError] = useState<string | null>(null);
  const [settingsNote, setSettingsNote] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [savingRecipient, setSavingRecipient] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [confirmRecipient, setConfirmRecipient] = useState(false);

  const applySettings = useCallback((settings: InstitutionSettingsDto) => {
    setRegistrationOpen(settings.publicRegistrationEnabled);
    setMaintenance(settings.maintenanceMode);
    setSavedRecipient(settings.manualRecipient);
    setRecipient(settings.manualRecipient ?? '');
    setRecipientState(settings.recipientConfigured && settings.manualRecipient ? 'Saved' : 'Not saved');
    setLoaded(true);
  }, []);

  const loadSettings = useCallback(async () => {
    const settings = await fetchInstitutionSettings();
    applySettings(settings);
    return settings;
  }, [applySettings]);

  useEffect(() => {
    void loadSettings().catch((err) => {
      setLoaded(false);
      setRecipientState('Not available');
      setSettingsError(apiMessage(err, 'Could not load settings from the server.'));
    });
  }, [loadSettings]);

  async function saveRecipient(event: FormEvent) {
    event.preventDefault();
    setRecipientError(null);
    setRecipientNote(null);
    const value = recipient.trim();
    if (!isLikelyMpesaRecipient(value)) {
      setRecipientError('Enter a valid M-Pesa recipient, such as +254715238217.');
      return;
    }
    if (!confirmRecipient) {
      setRecipientError('Confirm that students must send money to this number before saving.');
      return;
    }
    setSavingRecipient(true);
    try {
      const saved = await updateInstitutionSettings({
        mpesaManualRecipient: value,
        confirmRecipient: true,
      });
      if (!saved.recipientConfigured || !saved.manualRecipient) {
        setRecipientError('The recipient was not saved.');
        return;
      }
      applySettings(saved);
      setConfirmRecipient(false);
      setRecipientNote(`M-Pesa recipient saved: ${saved.manualRecipient}.`);
    } catch (err) {
      setRecipientNote(null);
      setRecipientError(apiMessage(err, 'Could not save the recipient.'));
    } finally {
      setSavingRecipient(false);
    }
  }

  async function saveSettings(event: FormEvent) {
    event.preventDefault();
    setSettingsError(null);
    setSettingsNote(null);
    if (!loaded) {
      setSettingsError('Settings could not be loaded, so they were not saved.');
      return;
    }
    setSavingSettings(true);
    try {
      const saved = await updateInstitutionSettings({
        publicRegistrationEnabled: registrationOpen,
        maintenanceMode: maintenance,
      });
      applySettings(saved);
      if (saved.publicRegistrationEnabled !== registrationOpen || saved.maintenanceMode !== maintenance) {
        setSettingsError('The server did not save the settings you sent.');
        return;
      }
      setSettingsNote(
        `Settings saved. Public registration is ${saved.publicRegistrationEnabled ? 'open' : 'closed'}. Maintenance mode is ${saved.maintenanceMode ? 'on' : 'off'}.`,
      );
    } catch (err) {
      setSettingsNote(null);
      setSettingsError(apiMessage(err, 'Could not save settings.'));
      try {
        await loadSettings();
      } catch {
        setLoaded(false);
      }
    } finally {
      setSavingSettings(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="System settings"
        description="These settings are stored for the institution and loaded from the server."
      />
      <form onSubmit={(event) => void saveRecipient(event)} className="mb-6 max-w-xl space-y-3 rounded-xl border border-navy/8 bg-white p-6">
        <h2 className="text-sm font-semibold text-navy">M-Pesa recipient</h2>
        <p className="text-sm text-navy/60">
          Status: {recipientState}. The institution recipient is {OFFICIAL_RECIPIENT}.
        </p>
        {savedRecipient ? (
          <p className="text-sm font-medium text-navy">Saved recipient: {savedRecipient}</p>
        ) : null}
        <input
          value={recipient}
          onChange={(event) => setRecipient(event.target.value)}
          placeholder={OFFICIAL_RECIPIENT}
          className="w-full rounded-md border border-navy/15 px-3 py-2 text-sm"
        />
        <label className="flex items-start gap-2 text-sm text-navy/80">
          <input
            type="checkbox"
            checked={confirmRecipient}
            onChange={(event) => setConfirmRecipient(event.target.checked)}
            className="mt-1 h-4 w-4 accent-royal"
          />
          <span>
            I confirm students must Send Money to this number. The official default is {OFFICIAL_RECIPIENT}.
            An arbitrary Kenyan mobile is not used unless this box is checked.
          </span>
        </label>
        {recipientError ? <p className="text-sm text-red-600">{recipientError}</p> : null}
        {recipientNote ? <p className="text-sm text-emerald-700">{recipientNote}</p> : null}
        <button
          type="submit"
          disabled={savingRecipient}
          className="rounded-md bg-navy px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {savingRecipient ? 'Saving…' : 'Save recipient'}
        </button>
      </form>

      <form onSubmit={(event) => void saveSettings(event)} className="max-w-xl space-y-4 rounded-xl border border-navy/8 bg-white p-6">
        <label className="flex items-center justify-between gap-4 border-b border-navy/5 pb-4">
          <div>
            <p className="text-sm font-semibold text-navy">Public registration</p>
            <p className="mt-0.5 text-xs text-navy/50">
              When off, new student registration is rejected. Existing students can still sign in.
            </p>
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
            <p className="mt-0.5 text-xs text-navy/50">
              Shows a notice on public pages and pauses new registration. Super Admin access stays open.
            </p>
          </div>
          <input
            type="checkbox"
            checked={maintenance}
            onChange={(e) => setMaintenance(e.target.checked)}
            className="h-4 w-4 accent-royal"
          />
        </label>

        <button
          type="submit"
          disabled={!loaded || savingSettings}
          className="rounded-md bg-navy px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {savingSettings ? 'Saving…' : 'Save settings'}
        </button>
        {settingsError ? <p className="text-sm text-red-600">{settingsError}</p> : null}
        {settingsNote ? <p className="text-sm text-emerald-700">{settingsNote}</p> : null}
      </form>
    </div>
  );
}
