import type { Response } from 'express';
import type { AuthRequest } from '../../types';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiError } from '../../utils/ApiError';
import {
  getCourseAccessForStudent,
  getPublishedCourseBySlug,
  listProtectedLessons,
  listPublishedCourses,
} from '../../services/courses/courseService';

function param(value: string | string[] | undefined, label: string): string {
  const id = Array.isArray(value) ? value[0] : value;
  if (!id) throw new ApiError(400, `${label} is required`);
  return id;
}

export const listCourses = asyncHandler(async (_req, res: Response) => {
  const { courses, missingOfficialCourses, expectedOfficialCount } = await listPublishedCourses();
  const missingLabel = missingOfficialCourses.map((row) => row.title).join(', ');
  res.status(200).json({
    success: true,
    message:
      missingOfficialCourses.length > 0
        ? `Published courses. Missing official catalogue entries: ${missingLabel}. Run the approved catalogue seed script; GET /api/courses does not insert records.`
        : 'Published courses',
    data: {
      courses,
      catalogue: {
        expectedCount: expectedOfficialCount,
        missing: missingOfficialCourses,
      },
    },
  });
});

export const getCourseBySlug = asyncHandler(async (req, res: Response) => {
  const course = await getPublishedCourseBySlug(param(req.params.slug, 'slug'));
  res.status(200).json({
    success: true,
    message: 'Course details',
    data: { course },
  });
});

export const getMyCourseAccess = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  const result = await getCourseAccessForStudent(
    req.user.id,
    param(req.params.courseId, 'courseId'),
  );
  res.status(200).json({
    success: true,
    message: 'Course access',
    data: result,
  });
});

export const listMyCourseLessons = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  const lessons = await listProtectedLessons(
    req.user.id,
    param(req.params.courseId, 'courseId'),
  );
  res.status(200).json({
    success: true,
    message: 'Course lessons',
    data: { lessons },
  });
});
