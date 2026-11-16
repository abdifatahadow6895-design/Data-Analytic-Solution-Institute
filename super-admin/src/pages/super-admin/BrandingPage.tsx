import { useState } from 'react';
import { InstitutionalLogo } from '@/components/branding/InstitutionalLogo';
import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { APP_NAME, APP_SLOGAN } from '@/utils/constants';

const PALETTE = [
  { name: 'Navy', hex: '#0B1F4A' },
  { name: 'Royal Blue', hex: '#1565C0' },
  { name: 'Green', hex: '#2E7D32' },
  { name: 'Gold', hex: '#F5C518' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Light Grey', hex: '#F4F7FB' },
] as const;

export function BrandingPage() {
  const [sloganDraft, setSloganDraft] = useState(APP_SLOGAN);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  return (
    <div>
      <PageHeader
        title="Institution branding"
        description="Official identity used across the public site and dashboards."
      />
      <DemoBanner>
        Branding edits are preview-only in this build. Logo and colours remain the institutional
        standards unless a branding API is configured.
      </DemoBanner>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-navy/8 bg-white p-6">
          <h2 className="text-sm font-semibold text-navy">Current identity</h2>
          <div className="mt-5 flex items-center gap-4">
            <InstitutionalLogo size="lg" variant="mark" />
            <div>
              <p className="text-lg font-semibold text-navy">{APP_NAME}</p>
              <p className="mt-1 text-sm text-navy/55">{APP_SLOGAN}</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {PALETTE.map((swatch) => (
              <div key={swatch.hex} className="text-center">
                <div
                  className="mx-auto h-10 w-10 rounded-md border border-navy/10"
                  style={{ backgroundColor: swatch.hex }}
                />
                <p className="mt-1.5 text-[10px] font-medium text-navy/70">{swatch.name}</p>
                <p className="text-[10px] text-navy/40">{swatch.hex}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-navy/8 bg-white p-6">
          <h2 className="text-sm font-semibold text-navy">Slogan preview</h2>
          <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-navy/50">
            Draft slogan
            <input
              value={sloganDraft}
              onChange={(e) => setSloganDraft(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-navy/15 bg-light-grey px-3 py-2.5 text-sm outline-none focus:border-royal"
            />
          </label>
          <p className="mt-4 rounded-lg bg-light-grey px-4 py-3 text-sm text-navy/70">
            Preview: <span className="font-medium text-navy">{sloganDraft || '—'}</span>
          </p>
          <button
            type="button"
            onClick={() =>
              setSavedNote(
                'Demonstration only: branding was not persisted. Official slogan remains unchanged.',
              )
            }
            className="mt-5 rounded-md bg-navy px-4 py-2.5 text-sm font-semibold text-white"
          >
            Save draft (demo)
          </button>
          {savedNote ? <p className="mt-3 text-sm text-amber-800">{savedNote}</p> : null}
        </section>
      </div>
    </div>
  );
}
