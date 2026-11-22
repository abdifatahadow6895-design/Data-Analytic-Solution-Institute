import type { Types } from 'mongoose';
import { ApiError } from '../../utils/ApiError';
import { evaluateCourseAccess, type StudentAccessResult } from '../access/courseAccess';

/**
 * Live session join uses the same compulsory paid-subscription rule as course materials.
 */
export async function evaluateStudentLiveSessionAccess(
  studentId: string,
  courseId: string | Types.ObjectId,
  now: Date = new Date(),
): Promise<StudentAccessResult> {
  const result = await evaluateCourseAccess(studentId, courseId, now);
  if (result.allowed) {
    return result;
  }
  return {
    ...result,
    reason: result.reason.replace('course materials', 'live sessions').replace('this course', 'this live session'),
  };
}

export async function assertStudentCanAccessCourse(
  studentId: string,
  courseId: string | Types.ObjectId,
): Promise<void> {
  const result = await evaluateStudentLiveSessionAccess(studentId, courseId);
  if (!result.allowed) {
    throw new ApiError(403, result.reason);
  }
}
