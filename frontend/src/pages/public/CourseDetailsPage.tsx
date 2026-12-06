import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { Badge } from '@/components/ui/Badge';
import { fetchCourseBySlug, formatKes, type CourseDto } from '@/services/billing';
import api from '@/services/api';

export function CourseDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const [course, setCourse] = useState<CourseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [packageLabel, setPackageLabel] = useState('Loading price…');

  useEffect(() => {
    if (!slug) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    void (async () => {
      try {
        const [course, status] = await Promise.all([
          fetchCourseBySlug(slug),
          api.get('/payments/mpesa/status'),
        ]);
        setCourse(course);
        const amount = status.data?.data?.packagePriceKes as number | undefined;
        setPackageLabel(amount && amount >= 1 ? `${formatKes(amount)} / month` : 'Monthly package price not available');
      } catch (err) {
        if (isAxiosError(err) && err.response?.status === 404) {
          setNotFound(true);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-14">
        <p className="text-sm text-navy/55">Loading course…</p>
      </div>
    );
  }

  if (notFound || !course) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-14">
        <h1 className="text-2xl font-bold text-navy">Course not found</h1>
        <p className="mt-3 text-sm text-navy/60">This course is not published or does not exist.</p>
        <Link to="/courses" className="mt-6 inline-block text-sm font-semibold text-royal">
          ← Back to catalogue
        </Link>
      </div>
    );
  }

  const topics = course.topics ?? [];

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <Link to="/courses" className="text-sm font-medium text-royal hover:underline">
        ← Back to catalogue
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.4fr_0.8fr]">
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge>{course.level}</Badge>
            <Badge variant="muted">Monthly subscription</Badge>
          </div>
          <h1 className="mt-4 text-3xl font-bold text-navy sm:text-4xl">{course.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-navy/65">{course.description}</p>

          {course.contentOverview ? (
            <p className="mt-4 text-sm text-navy/60">{course.contentOverview}</p>
          ) : null}

          <h2 className="mt-10 text-lg font-semibold text-navy">What you will cover</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {topics.map((topic) => (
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
          <p className="text-xs font-semibold uppercase tracking-wide text-navy/45">Course fee</p>
          <p className="mt-2 text-3xl font-bold text-navy">
            {packageLabel}
          </p>
          <p className="mt-2 text-sm text-navy/55">{course.duration}</p>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              to="/register-and-pay"
              className="rounded-md bg-gold px-4 py-2.5 text-center text-sm font-semibold text-navy transition hover:brightness-105"
            >
              Register & pay
            </Link>
            <Link
              to="/contact"
              className="rounded-md border border-navy/15 px-4 py-2.5 text-center text-sm font-semibold text-navy transition hover:bg-light-grey"
            >
              Ask a question
            </Link>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-navy/45">
            The monthly package price is shown above. Pay by M-Pesa only after the recipient number
            is configured, then submit the transaction reference. Access to this course unlocks after
            Super Admin verification.
          </p>
        </aside>
      </div>
    </div>
  );
}