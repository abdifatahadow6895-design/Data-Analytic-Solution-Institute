import { Enrollment } from '../../models/Enrollment';
import { Subscription } from '../../models/Subscription';
import { ApiError } from '../../utils/ApiError';
import type { Types } from 'mongoose';

export type StudentAccessResult =
  | { allowed: true }
  | { allowed: false; reason: string };

/**
 * Students may join only when enrolled in the course AND holding an active,
 * non-expired paid subscription for that same course.
 */
export async function evaluateStudentLiveSessionAccess(
  studentId: string,
  courseId: string | Types.ObjectId,
  now: Date = new Date(),
): Promise<StudentAccessResult> {
  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
    status: 'active',
  }).lean();

  if (!enrollment) {
    return {
      allowed: false,
      reason: 'You must be enrolled in this course to join the live session.',
    };
  }

  const subscription = await Subscription.findOne({
    student: studentId,
    course: courseId,
    status: 'active',
    startsAt: { $lte: now },
    expiresAt: { $gt: now },
  }).lean();

  if (!subscription) {
    const latest = await Subscription.findOne({
      student: studentId,
      course: courseId,
    })
      .sort({ updatedAt: -1 })
      .lean();

    if (!latest) {
      return {
        allowed: false,
        reason: 'An active paid subscription is required to join this live session.',
      };
    }

    if (latest.status === 'pending') {
      return {
        allowed: false,
        reason: 'Your subscription payment is still pending.',
      };
    }
    if (latest.status === 'unpaid') {
      return {
        allowed: false,
        reason: 'Your subscription is unpaid. Complete payment to join live sessions.',
      };
    }
    if (latest.status === 'expired' || latest.expiresAt <= now) {
      return {
        allowed: false,
        reason: 'Your course subscription has expired.',
      };
    }

    return {
      allowed: false,
      reason: 'An active paid subscription is required to join this live session.',
    };
  }

  return { allowed: true };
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
