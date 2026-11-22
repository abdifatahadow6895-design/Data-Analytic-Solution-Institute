import { Course } from '../../models/Course';
import { Lesson } from '../../models/Lesson';
import { ApiError } from '../../utils/ApiError';
import { assertCourseAccess, evaluateCourseAccess } from '../access/courseAccess';
import { ensureCatalogueSeeded } from './catalogueSeed';

function serializeCourse(course: {
  _id: { toString(): string };
  title: string;
  slug: string;
  description?: string;
  contentOverview?: string;
  duration: string;
  level: string;
  learningOutcomes?: string[];
  topics?: string[];
  monthlyPriceKes: number;
  currency: string;
  status: string;
}) {
  return {
    id: course._id.toString(),
    title: course.title,
    slug: course.slug,
    description: course.description ?? '',
    contentOverview: course.contentOverview ?? '',
    duration: course.duration,
    level: course.level,
    learningOutcomes: course.learningOutcomes ?? [],
    topics: course.topics ?? [],
    monthlyPriceKes: course.monthlyPriceKes,
    currency: course.currency,
    status: course.status,
  };
}

export async function listPublishedCourses() {
  await ensureCatalogueSeeded();
  const courses = await Course.find({ status: 'published' }).sort({ title: 1 }).lean();
  return courses.map(serializeCourse);
}

export async function getPublishedCourseBySlug(slug: string) {
  await ensureCatalogueSeeded();
  const course = await Course.findOne({ slug, status: 'published' }).lean();
  if (!course) {
    throw new ApiError(404, 'Course not found');
  }
  return serializeCourse(course);
}

export async function getCourseAccessForStudent(studentId: string, courseId: string) {
  const course = await Course.findById(courseId).lean();
  if (!course || course.status !== 'published') {
    throw new ApiError(404, 'Course not found');
  }
  const access = await evaluateCourseAccess(studentId, courseId);
  return {
    course: serializeCourse(course),
    access,
  };
}

export async function listProtectedLessons(studentId: string, courseId: string) {
  await assertCourseAccess(studentId, courseId);
  const lessons = await Lesson.find({ course: courseId, isPublished: true })
    .sort({ order: 1 })
    .lean();
  return lessons.map((lesson) => ({
    id: lesson._id.toString(),
    title: lesson.title,
    description: lesson.description,
    order: lesson.order,
    videoUrl: lesson.videoUrl,
  }));
}
