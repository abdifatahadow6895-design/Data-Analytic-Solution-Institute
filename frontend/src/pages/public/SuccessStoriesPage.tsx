import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';

export function SuccessStoriesPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet">Outcomes</p>
      <h1 className="mt-3 text-3xl font-bold text-navy sm:text-4xl">Student success stories</h1>
      <p className="mt-3 max-w-2xl text-base text-navy/60">
        Verified graduate stories and testimonials will appear here once students consent to
        publication.
      </p>

      <div className="mt-6">
        <DemoBanner>
          No invented testimonials. These cards reserve layout space for institution-approved success
          stories only.
        </DemoBanner>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {['Placeholder A', 'Placeholder B', 'Placeholder C'].map((label) => (
          <article
            key={label}
            className="rounded-2xl border border-dashed border-violet/30 bg-gradient-to-br from-white to-violet/5 p-6 shadow-sm"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-violet to-royal text-sm font-bold text-white">
              DS
            </div>
            <div className="mt-4">
              <Badge variant="warning">Pending approval</Badge>
            </div>
            <p className="mt-4 text-sm italic leading-relaxed text-navy/45">
              “Approved student outcome narrative will appear in this space.”
            </p>
            <p className="mt-4 text-xs font-semibold text-navy/40">{label}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
