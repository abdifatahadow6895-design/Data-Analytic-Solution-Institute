import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';
import { DEMO_COURSES, formatKes } from '@/data/demoCourses';
import { publicCourseUrl } from '@/utils/apps';

export function CatalogPage() {
  return (
    <div>
      <PageHeader
        title="Course catalogue"
        description="Browse available analytics programmes and registration options."
      />
      <DemoBanner>
        Student catalogue mirrors the public demonstration programmes.
      </DemoBanner>
      <div className="grid gap-4 md:grid-cols-2">
        {DEMO_COURSES.map((course) => (
          <div key={course.slug} className="rounded-xl border border-navy/8 bg-white p-5">
            <Badge>{course.level}</Badge>
            <h2 className="mt-3 text-lg font-semibold text-navy">{course.title}</h2>
            <p className="mt-2 text-sm text-navy/60">{course.summary}</p>
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-navy">
                {formatKes(course.monthlyPriceKes)}
                <span className="font-normal text-navy/50"> / mo</span>
              </p>
              <a href={publicCourseUrl(course.slug)} className="text-sm font-semibold text-royal hover:underline">
                View details
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
