import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { SearchInput } from '@/components/ui/SearchInput';
import { DEMO_COURSES, formatKes } from '@/data/demoCourses';

const levels = ['All', 'Beginner', 'Intermediate', 'Advanced'] as const;

export function CourseCatalogPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [level, setLevel] = useState<(typeof levels)[number]>('All');

  useEffect(() => {
    setQuery(searchParams.get('q') ?? '');
  }, [searchParams]);

  const courses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_COURSES.filter((course) => {
      const matchesLevel = level === 'All' || course.level === level;
      const matchesQuery =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.summary.toLowerCase().includes(q) ||
        course.topics.some((t) => t.toLowerCase().includes(q));
      return matchesLevel && matchesQuery;
    });
  }, [query, level]);

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet">Programmes</p>
      <h1 className="mt-3 text-3xl font-bold text-navy sm:text-4xl">Course catalogue</h1>
      <p className="mt-3 max-w-2xl text-base text-navy/60">
        Browse demonstration programmes. Select a course for syllabus highlights and next steps.
      </p>

      <div className="mt-6">
        <DemoBanner>
          Catalogue content is demonstration data for review. Live course records will load from
          the database when course management APIs are enabled.
        </DemoBanner>
      </div>

      <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search courses or topics…"
          className="sm:max-w-sm sm:flex-1"
        />
        <div className="flex flex-wrap gap-2">
          {levels.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setLevel(item)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                level === item
                  ? 'bg-navy text-white'
                  : 'border border-navy/15 bg-white text-navy/70 hover:border-navy/30'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
          <article
            key={course.slug}
            className="flex flex-col rounded-2xl border border-navy/8 bg-white p-6 shadow-sm shadow-navy/5"
          >
            <div className="flex flex-wrap gap-2">
              <Badge>{course.level}</Badge>
              <Badge variant="muted">Monthly</Badge>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-navy">{course.title}</h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-navy/60">{course.summary}</p>
            <p className="mt-4 text-xs text-navy/45">{course.duration}</p>
            <div className="mt-5 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-navy">
                {formatKes(course.monthlyPriceKes)}
                <span className="font-normal text-navy/50"> / mo</span>
              </p>
              <Link
                to={`/courses/${course.slug}`}
                className="inline-flex items-center gap-1 text-sm font-semibold text-royal hover:underline"
              >
                Details <ArrowRight size={15} />
              </Link>
            </div>
          </article>
        ))}
      </div>

      {courses.length === 0 ? (
        <p className="mt-10 text-center text-sm text-navy/55">No courses match your filters.</p>
      ) : null}
    </div>
  );
}
