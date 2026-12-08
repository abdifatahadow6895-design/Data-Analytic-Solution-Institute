import { Course } from '../../models/Course';
import { Lesson } from '../../models/Lesson';
import { ApiError } from '../../utils/ApiError';
import { assertCourseAccess, evaluateCourseAccess } from '../access/courseAccess';
import { configuredMonthlyPriceKes } from './coursePricing';
import { OFFICIAL_COURSE_SLUGS, OFFICIAL_COURSE_TITLES } from './catalogueDefinition';
import { reportOfficialCatalogueGaps } from './catalogueReport';
import { getMonthlyPackagePriceKes } from '../institution/billingPolicy';

function serializeCourse(
  course: {
    _id: { toString(): string };
    title: string;
    slug: string;
    description?: string;
    contentOverview?: string;
    duration: string;
    level: string;
    learningOutcomes?: string[];
    topics?: string[];
    pricingModel?: string;
    oneTimePriceKes?: number;
    monthlyPriceKes: number;
    currency: string;
    status: string;
    isOfficialCatalogue?: boolean;
    teacherIds?: { toString(): string }[];
  },
  packagePriceKes?: number,
) {
  const pricingModel = (course.pricingModel ?? 'monthly') as 'one_time' | 'monthly';
  const priceKes = packagePriceKes ?? configuredMonthlyPriceKes(course) ?? 0;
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
    pricingModel,
    oneTimePriceKes: course.oneTimePriceKes ?? priceKes,
    monthlyPriceKes: course.monthlyPriceKes,
    packagePriceKes: priceKes,
    priceKes,
    currency: course.currency,
    status: course.status,
    isOfficialCatalogue: Boolean(course.isOfficialCatalogue),
    teacherIds: (course as { teacherIds?: { toString(): string }[] }).teacherIds?.map((id) => id.toString()) ?? [],
  };
}

export function officialCatalogueFilter() {
  return {
    $or: [
      { isOfficialCatalogue: true },
      { slug: { $in: [...OFFICIAL_COURSE_SLUGS] } },
      { title: { $in: [...OFFICIAL_COURSE_TITLES] } },
    ],
  };
}

export async function listPublishedCourses() {
  const packagePriceKes = await getMonthlyPackagePriceKes();
  const [courses, catalogue] = await Promise.all([
    Course.find({
      status: 'published',
      ...officialCatalogueFilter(),
    })
      .sort({ title: 1 })
      .lean(),
    reportOfficialCatalogueGaps(),
  ]);
  return {
    courses: courses.map((course) => serializeCourse(course, packagePriceKes)),
    missingOfficialCourses: catalogue.missing,
    expectedOfficialCount: catalogue.expectedCount,
  };
}

export async function getPublishedCourseBySlug(slug: string) {
  const course = await Course.findOne({ slug, status: 'published' }).lean();
  if (!course) {
    throw new ApiError(404, 'Course not found');
  }
  const packagePriceKes = await getMonthlyPackagePriceKes();
  return serializeCourse(course, packagePriceKes);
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