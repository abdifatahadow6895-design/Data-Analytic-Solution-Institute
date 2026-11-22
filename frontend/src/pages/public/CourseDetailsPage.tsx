import { Link, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { formatKes, getDemoCourse } from '@/data/demoCourses';

export function CourseDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const course = slug ? getDemoCourse(slug) : undefined;

  if (!course) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-14">
        <h1 className="text-2xl font-bold text-navy">Course not found</h1>
        <p className="mt-3 text-sm text-navy/60">
          This demonstration catalogue entry does not exist.
        </p>
        <Link to="/courses" className="mt-6 inline-block text-sm font-semibold text-royal">
          ← Back to catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <Link to="/courses" className="text-sm font-medium text-royal hover:underline">
        ← Back to catalogue
      </Link>

      <DemoBanner className="mt-6">
        Course details below are demonstration content for presentation review.
      </DemoBanner>

      <div className="mt-2 grid gap-10 lg:grid-cols-[1.4fr_0.8fr]">
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge>{course.level}</Badge>
            <Badge variant="muted">{course.format}</Badge>
          </div>
          <h1 className="mt-4 text-3xl font-bold text-navy sm:text-4xl">{course.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-navy/65">{course.summary}</p>

          <h2 className="mt-10 text-lg font-semibold text-navy">What you will cover</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {course.topics.map((topic) => (
              <li
                key={topic}
                className="rounded-lg border border-navy/8 bg-white px-3 py-2 text-sm text-navy/75"
              >
                {topic}
              </li>
            ))}
          </ul>
        </div>

        <aside className="h-fit rounded-2xl border border-navy/8 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-navy/45">
            Monthly subscription
          </p>
          <p className="mt-2 text-3xl font-bold text-navy">
            {formatKes(course.monthlyPriceKes)}
            <span className="text-base font-normal text-navy/50"> / month</span>
          </p>
          <p className="mt-2 text-sm text-navy/55">{course.duration}</p>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              to="/register-and-pay"
              className="rounded-md bg-gold px-4 py-2.5 text-center text-sm font-semibold text-navy transition hover:brightness-105"
            >
              Register Now
            </Link>
            <Link
              to="/contact"
              className="rounded-md border border-navy/15 px-4 py-2.5 text-center text-sm font-semibold text-navy transition hover:bg-light-grey"
            >
              Ask a question
            </Link>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-navy/45">
            Pay via M-Pesa Send Money. Course access unlocks after administrator verification.
          </p>
        </aside>
      </div>
    </div>
  );
}
