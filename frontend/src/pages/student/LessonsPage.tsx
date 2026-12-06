import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { fetchCourseLessons, fetchStudentBillingDashboard } from '@/services/billing';
import { completeLesson, fetchProgress, type ProgressDto } from '@/services/learning';

export function LessonsPage() {
  const [params] = useSearchParams();
  const courseId = params.get('courseId');
  const [lessons, setLessons] = useState<Array<{ id: string; title: string; description: string }>>(
    [],
  );
  const [error, setError] = useState<string | null>(null);
  const [lockedReason, setLockedReason] = useState<string | null>(null);
  const [courseTitle, setCourseTitle] = useState('Recorded lessons');
  const [progress, setProgress] = useState<ProgressDto | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const dash = await fetchStudentBillingDashboard();
        if (!courseId) {
          const firstPaid = dash.courses.find((c) => c.access.allowed);
          if (!firstPaid) {
            setLockedReason(
              'No active paid subscription found. Pay for a course to unlock lessons.',
            );
            return;
          }
          setCourseTitle(firstPaid.course.title);
          setLessons(await fetchCourseLessons(firstPaid.course.id));
          setProgress(await fetchProgress(firstPaid.course.id));
          return;
        }

        const match = dash.courses.find((c) => c.course.id === courseId);
        if (match) setCourseTitle(match.course.title);
        if (match && !match.access.allowed) {
          setLockedReason(match.access.reason || 'Active subscription required.');
          return;
        }
        setLessons(await fetchCourseLessons(courseId));
        setProgress(await fetchProgress(courseId));
      } catch (err) {
        if (isAxiosError(err) && err.response?.status === 403) {
          setLockedReason(
            (err.response.data?.message as string) ||
              'An active paid subscription is required for these lessons.',
          );
          return;
        }
        setError(
          isAxiosError(err)
            ? (err.response?.data?.message as string) || 'Failed to load lessons'
            : 'Failed to load lessons',
        );
      }
    })();
  }, [courseId]);

  return (
    <div>
      <PageHeader
        title={courseTitle}
        description="Protected recorded lessons. Unlocked only after verified successful payment."
      />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {lockedReason ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-5 text-sm text-amber-900">
          <p>{lockedReason}</p>
          <Link
            to={courseId ? `/student/payments?courseId=${courseId}` : '/student/payments'}
            className="mt-3 inline-block font-semibold text-royal underline"
          >
            Go to payment page
          </Link>
        </div>
      ) : (
        <>
        {progress ? (
          <p className="mb-4 text-sm text-navy/60">
            Progress: {progress.lessonsCompleted}/{progress.lessons} lessons · {progress.assignmentsSubmitted}/{progress.assignments} assignments · {progress.quizzesPassed}/{progress.quizzes} quizzes passed
          </p>
        ) : null}
        <ul className="space-y-3">
          {lessons.map((lesson) => (
            <li key={lesson.id} className="rounded-xl border border-navy/8 bg-white px-4 py-4">
              <p className="font-semibold text-navy">{lesson.title}</p>
              <p className="mt-1 text-sm text-navy/60">{lesson.description}</p>
              <button
                type="button"
                className="mt-2 text-xs font-semibold text-royal"
                onClick={() => void completeLesson(lesson.id).then(setProgress)}
              >
                Mark complete
              </button>
            </li>
          ))}
          {lessons.length === 0 ? (
            <p className="text-sm text-navy/50">No published lessons for this course yet.</p>
          ) : null}
        </ul>
        </>
      )}
    </div>
  );
}
