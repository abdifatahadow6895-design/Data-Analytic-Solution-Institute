import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays } from 'lucide-react';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';
import { getDemoInstructor } from '@/data/demoInstructors';

export function InstructorDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const person = slug ? getDemoInstructor(slug) : undefined;

  if (!person) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 text-center">
        <h1 className="text-2xl font-bold text-navy">Instructor not found</h1>
        <p className="mt-2 text-sm text-navy/55">This profile is not in the directory.</p>
        <Link to="/instructors" className="mt-6 inline-block text-sm font-semibold text-royal">
          ← Back to instructors
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-14">
      <Link
        to="/instructors"
        className="inline-flex items-center gap-2 text-sm font-semibold text-royal hover:underline"
      >
        <ArrowLeft size={16} />
        Instructor directory
      </Link>

      <div className="mt-6 overflow-hidden rounded-2xl border border-navy/8 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-navy via-[#132a5c] to-royal px-6 py-8 text-white sm:px-8">
          <div className="flex flex-wrap items-start gap-6">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-violet to-cyan text-2xl font-bold text-white">
              IP
            </div>
            <div>
              <Badge variant="warning">Placeholder profile</Badge>
              <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{person.displayName}</h1>
              <p className="mt-1 text-sm text-white/75">{person.title}</p>
            </div>
          </div>
        </div>

        <div className="space-y-8 p-6 sm:p-8">
          <DemoBanner>
            This page uses placeholder content only. Names, photos, qualifications and schedules
            must be replaced with institution-approved instructor data.
          </DemoBanner>

          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-navy/45">Biography</h2>
            <p className="mt-2 text-sm leading-relaxed text-navy/70">{person.biography}</p>
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-navy/45">
                Qualifications
              </h2>
              <ul className="mt-2 space-y-2">
                {person.qualifications.map((q) => (
                  <li key={q} className="text-sm text-navy/70">
                    • {q}
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-navy/45">
                Experience
              </h2>
              <p className="mt-2 text-sm text-navy/70">{person.experience}</p>
            </section>
          </div>

          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-navy/45">
              Areas of expertise
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {person.expertise.map((tag) => (
                <li
                  key={tag}
                  className="rounded-md bg-light-grey px-3 py-1.5 text-xs font-semibold text-navy"
                >
                  {tag}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-navy/45">
              Courses taught
            </h2>
            <ul className="mt-3 space-y-2">
              {person.coursesTaught.map((c) => (
                <li
                  key={c}
                  className="rounded-xl border border-navy/8 bg-light-grey/50 px-4 py-3 text-sm font-medium text-navy"
                >
                  {c}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-navy/8 bg-light-grey/60 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-navy">
              <CalendarDays size={16} className="text-royal" />
              Teaching schedule
            </div>
            <p className="mt-2 text-sm text-navy/60">{person.schedule}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
