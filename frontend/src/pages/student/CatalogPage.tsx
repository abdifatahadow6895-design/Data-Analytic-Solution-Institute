import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { fetchMpesaStatus, fetchPublishedCourses, formatKes, type CourseDto } from '@/services/billing';

export function CatalogPage() {
  const [courses, setCourses] = useState<CourseDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [packageLabel, setPackageLabel] = useState('Loading price…');

  useEffect(() => {
    void (async () => {
      try {
        const [courses, status] = await Promise.all([fetchPublishedCourses(), fetchMpesaStatus()]);
        setCourses(courses);
        setPackageLabel(
          status.packagePriceKes && status.packagePriceKes >= 1
            ? `${formatKes(status.packagePriceKes)} / month package`
            : 'Monthly package price not available',
        );
      } catch (err) {
        setError(
          isAxiosError(err)
            ? (err.response?.data?.message as string) || 'Failed to load courses'
            : 'Failed to load courses',
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div>
      <PageHeader
        title="Available Courses"
        description="Official catalogue. Every selected course is covered by one monthly package. Access unlocks after M-Pesa verification."
      />
      {loading ? <p className="text-sm text-navy/55">Loading catalogue…</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="grid gap-4 md:grid-cols-2">
        {courses.map((course) => (
          <article key={course.id} className="rounded-xl border border-navy/8 bg-white p-5 shadow-sm">
            <Badge>{course.level}</Badge>
            <h2 className="mt-3 text-lg font-semibold text-navy">{course.title}</h2>
            <p className="mt-2 text-sm text-navy/60">{course.description}</p>
            <p className="mt-2 text-xs text-navy/45">{course.duration}</p>
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-navy">
                {packageLabel}
              </p>
              <Link
                to={`/student/payments?courseId=${course.id}`}
                className="rounded-md bg-gradient-to-r from-violet to-royal px-3 py-2 text-xs font-semibold text-white"
              >
                Pay & unlock
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
