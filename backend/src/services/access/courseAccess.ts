import { Enrollment } from '../../models/Enrollment';
import { Subscription } from '../../models/Subscription';
import { ApiError } from '../../utils/ApiError';
import type { Types } from 'mongoose';

export type StudentAccessResult =
  | { allowed: true; subscriptionId: string; expiresAt: Date }
  | { allowed: false; reason: string; code: 'not_enrolled' | 'pending' | 'unpaid' | 'expired' | 'missing' };

/**
 * Course materials require verified payment access for that specific course.
 */
export async function evaluateCourseAccess(
  studentId: string,
  courseId: string | Types.ObjectId,
  now: Date = new Date(),
): Promise<StudentAccessResult> {
  await Subscription.updateMany(
    {
      student: studentId,
      course: courseId,
      status: 'active',
      billingType: { $ne: 'one_time' },
      expiresAt: { $lte: now },
    },
    { $set: { status: 'expired' } },
  );

  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
    status: 'active',
  }).lean();

  const subscription = await Subscription.findOne({
    student: studentId,
    course: courseId,
    status: 'active',
  }).lean();

  if (subscription && enrollment) {
    if (subscription.billingType === 'one_time') {
      return {
        allowed: true,
        subscriptionId: subscription._id.toString(),
        expiresAt: subscription.expiresAt,
      };
    }
    if (subscription.startsAt <= now && subscription.expiresAt > now) {
      return {
        allowed: true,
        subscriptionId: subscription._id.toString(),
        expiresAt: subscription.expiresAt,
      };
    }
  }

  const latest = await Subscription.findOne({
    student: studentId,
    course: courseId,
  })
    .sort({ updatedAt: -1 })
    .lean();

  if (!latest) {
    return {
      allowed: false,
      code: 'missing',
      reason:
        'This course needs an active monthly subscription. Complete M-Pesa payment and wait for Super Admin verification.',
    };
  }

  if (latest.status === 'pending') {
    return {
      allowed: false,
      code: 'pending',
      reason: 'Your payment is still pending. Course materials unlock only after verified successful payment.',
    };
  }

  if (latest.status === 'unpaid') {
    return {
      allowed: false,
      code: 'unpaid',
      reason: 'Payment was not completed or was rejected. Pay again to access this course.',
    };
  }

  if (latest.billingType !== 'one_time' && (latest.status === 'expired' || latest.expiresAt <= now)) {
    return {
      allowed: false,
      code: 'expired',
      reason: 'Your monthly subscription for this course has expired. Renew and wait for Super Admin verification.',
    };
  }

  if (!enrollment) {
    return {
      allowed: false,
      code: 'not_enrolled',
      reason: 'You are not enrolled in this course.',
    };
  }

  return {
    allowed: false,
    code: 'missing',
    reason: 'Verified payment is required for this course.',
  };
}

export async function assertCourseAccess(
  studentId: string,
  courseId: string | Types.ObjectId,
): Promise<{ subscriptionId: string; expiresAt: Date }> {
  const result = await evaluateCourseAccess(studentId, courseId);
  if (!result.allowed) {
    throw new ApiError(403, result.reason);
  }
  return { subscriptionId: result.subscriptionId, expiresAt: result.expiresAt };
}