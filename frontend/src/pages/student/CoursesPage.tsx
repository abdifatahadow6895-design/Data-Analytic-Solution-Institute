import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';
import { ProgressRing } from '@/components/charts/SimpleCharts';
import { DEMO_ENROLLMENTS } from '@/data/demoLearning';
import { publicCourseUrl } from '@/utils/apps';

export function CoursesPage() {
  return (
    <div>
      <PageHeader
        title="My courses"
        description="Courses linked to your demonstration student enrolments."
      />
      <DemoBanner>
        These enrolments are demonstration samples. They are not loaded from live subscription
        records yet.
      </DemoBanner>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DEMO_ENROLLMENTS.map((course) => (
          <article
            key={course.slug}
            className="flex flex-col rounded-2xl border border-navy/8 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge>{course.level}</Badge>
                <h2 className="mt-3 text-lg font-semibold text-navy">{course.title}</h2>
                <p className="mt-2 text-xs text-navy/50">Next lesson: {course.nextLesson}</p>
              </div>
              <ProgressRing percent={course.progress} />
            </div>
            <div className="mt-auto flex items-center justify-between gap-3 pt-5">
              <Badge variant={course.status === 'active' ? 'teal' : 'warning'}>{course.status}</Badge>
              <a
                href={publicCourseUrl(course.slug)}
                className="text-sm font-semibold text-royal hover:underline"
              >
                Open details
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
