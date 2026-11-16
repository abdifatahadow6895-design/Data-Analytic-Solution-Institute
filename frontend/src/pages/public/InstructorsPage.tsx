import { Link } from 'react-router-dom';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';
import { DEMO_INSTRUCTORS } from '@/data/demoInstructors';

export function InstructorsPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet">Faculty</p>
      <h1 className="mt-3 text-3xl font-bold text-navy sm:text-4xl">Instructor directory</h1>
      <p className="mt-3 max-w-2xl text-base text-navy/60">
        Initial-based avatars only — no human photographs. Profiles are placeholders until
        institution-approved staff details are provided.
      </p>

      <div className="mt-6">
        <DemoBanner>
          No real instructor identities are claimed. Replace placeholders with official DASI staff
          records before public launch.
        </DemoBanner>
      </div>

      <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {DEMO_INSTRUCTORS.map((person, idx) => (
          <Link
            key={person.slug}
            to={`/instructors/${person.slug}`}
            className="group flex flex-col rounded-2xl border border-navy/8 bg-white p-6 shadow-sm shadow-violet/5 transition hover:-translate-y-0.5 hover:border-violet/30 hover:shadow-md"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-violet to-royal text-lg font-bold text-white">
              {String(idx + 1).padStart(2, '0')}
            </div>
            <div className="mt-4">
              <Badge variant="warning">Placeholder</Badge>
            </div>
            <h2 className="mt-3 text-lg font-semibold text-navy group-hover:text-violet">
              {person.displayName}
            </h2>
            <p className="mt-1 text-sm text-navy/55">{person.title}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {person.expertise.slice(0, 3).map((tag) => (
                <li
                  key={tag}
                  className="rounded-md bg-violet/10 px-2 py-1 text-[11px] font-medium text-violet"
                >
                  {tag}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs font-semibold text-violet">View profile →</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
