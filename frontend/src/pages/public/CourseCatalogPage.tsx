import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { isAxiosError } from 'axios';
import { Badge } from '@/components/ui/Badge';
import { SearchInput } from '@/components/ui/SearchInput';
import {
  fetchPublishedCourses,
  formatKes,
  type CourseDto,
} from '@/services/billing';
import api from '@/services/api';

const levels = ['All', 'Beginner', 'Intermediate', 'Advanced'] as const;

export function CourseCatalogPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [level, setLevel] = useState<(typeof levels)[number]>('All');
  const [courses, setCourses] = useState<CourseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [packageLabel, setPackageLabel] = useState('Loading price…');

  useEffect(() => {
    setQuery(searchParams.get('q') ?? '');
  }, [searchParams]);

  useEffect(() => {
    void (async () => {
      try {
        const listed = await fetchPublishedCourses();
        setCourses(listed);
        if (listed.length === 0) {
          setError('The course API responded, but no published courses are available yet.');
        }
      } catch (err) {
        setError(
          isAxiosError(err)
            ? (err.response?.data?.message as string) ||
              (err.response?.status
                ? `The course API returned HTTP ${err.response.status}`
                : 'Could not reach the course API')
            : 'Could not reach the course API',
        );
      }
      try {
        const status = await api.get('/payments/mpesa/status');
        const amount = status.data?.data?.packagePriceKes as number | undefined;
        setPackageLabel(
          amount && amount >= 1 ? `${formatKes(amount)} / month package` : 'KES 5,000 / month package',
        );
      } catch {
        setPackageLabel('KES 5,000 / month package');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesLevel = level === 'All' || course.level === level;
      const matchesQuery =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.description.toLowerCase().includes(q) ||
        (course.topics ?? []).some((t) => t.toLowerCase().includes(q));
      return matchesLevel && matchesQuery;
    });
  }, [query, level, courses]);

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet">Programmes</p>
      <h1 className="mt-3 text-3xl font-bold text-navy sm:text-4xl">Course catalogue</h1>
      <p className="mt-3 max-w-2xl text-base text-navy/60">
        The six official programmes are included in one monthly package. The package price does not
        change when you select more than one course. Access to the courses you select unlocks after
        manual M-Pesa verification.
      </p>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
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

      {loading ? <p className="mt-8 text-sm text-navy/55">Loading catalogue…</p> : null}
      {error ? <p className="mt-8 text-sm text-red-600">{error}</p> : null}

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((course) => (
          <article
            key={course.id}
            className="flex flex-col rounded-2xl border border-navy/8 bg-white p-6 shadow-sm shadow-navy/5"
          >
            <div className="flex flex-wrap gap-2">
              <Badge>{course.level}</Badge>
              <Badge variant="muted">Monthly</Badge>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-navy">{course.title}</h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-navy/60">{course.description}</p>
            <p className="mt-4 text-xs text-navy/45">{course.duration}</p>
            <div className="mt-5 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-navy">
                {packageLabel}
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

      {filtered.length === 0 && !loading && !error ? (
        <p className="mt-8 text-sm text-navy/50">No courses match your filters.</p>
      ) : null}
    </div>
  );
}