import mongoose from 'mongoose';
import { Course } from '../../models/Course';
import { Enrollment } from '../../models/Enrollment';
import { Payment } from '../../models/Payment';
import { Subscription } from '../../models/Subscription';
import { User } from '../../models/User';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { evaluateCourseAccess } from '../access/courseAccess';
import { writeAuditLog } from '../audit/auditService';
import { initiateStkPush, normalizeMpesaPhone } from './mpesaService';
import { notifyUser } from '../notifications/notificationService';
import {
  addCalendarMonth,
  courseUnitPriceKes,
  ONE_TIME_ACCESS_EXPIRES_AT,
} from '../courses/coursePricing';
import {
  assertMpesaRecipientConfigured,
  getManualPaymentInstructions,
  getMonthlyPackagePriceKes,
} from '../institution/billingPolicy';

export { getManualPaymentInstructions };
import type { CoursePricingModel } from '../courses/coursePricing';

function normalizeCourseIdList(input: { courseId?: string; courseIds?: string[] }): string[] {
  const ids = input.courseIds?.length
    ? [...new Set(input.courseIds)]
    : input.courseId
      ? [input.courseId]
      : [];
  if (ids.length === 0) {
    throw new ApiError(400, 'Select at least one course');
  }
  return ids;
}

async function loadPurchasableCourses(
  studentId: string | null,
  courseIds: string[],
): Promise<{
  courses: Awaited<ReturnType<typeof Course.find>>;
  amount: number;
  pricingModel: CoursePricingModel;
}> {
  const courses = await Course.find({ _id: { $in: courseIds }, status: 'published' });
  if (courses.length !== courseIds.length) {
    throw new ApiError(404, 'One or more courses were not found or are unavailable');
  }

  const purchasable = [];
  for (const course of courses) {
    if (studentId) {
      const access = await evaluateCourseAccess(studentId, course._id);
      const existing = await Subscription.findOne({
        student: studentId,
        course: course._id,
        status: 'active',
      }).lean();
      // Preserve historical one-time access. Do not start a new monthly charge over it.
      if (access.allowed && existing?.billingType === 'one_time') {
        continue;
      }
    }
    purchasable.push(course);
  }

  if (purchasable.length === 0) {
    throw new ApiError(
      400,
      'You already have access to the selected course(s), or no payable course remains.',
    );
  }

  const amount = await getMonthlyPackagePriceKes();
  if (amount < 1) {
    throw new ApiError(400, 'Monthly package price is not configured.');
  }

  return { courses: purchasable, amount, pricingModel: 'monthly' as CoursePricingModel };
}

async function markPendingAccessForCourses(
  studentId: mongoose.Types.ObjectId,
  paymentId: mongoose.Types.ObjectId,
  courseIds: mongoose.Types.ObjectId[],
  billingType: CoursePricingModel,
) {
  const now = new Date();
  for (const courseId of courseIds) {
    const existingSub = await Subscription.findOne({ student: studentId, course: courseId }).sort({
      updatedAt: -1,
    });
    if (existingSub && existingSub.status === 'active' && existingSub.billingType === 'one_time') {
      continue;
    }
    if (
      existingSub &&
      existingSub.status === 'active' &&
      billingType === 'monthly' &&
      existingSub.expiresAt > now
    ) {
      continue;
    }
    if (existingSub) {
      existingSub.status = 'pending';
      existingSub.payment = paymentId;
      existingSub.billingType = billingType;
      existingSub.startsAt = now;
      existingSub.expiresAt = now;
      await existingSub.save();
    } else {
      await Subscription.create({
        student: studentId,
        course: courseId,
        payment: paymentId,
        billingType,
        status: 'pending',
        startsAt: now,
        expiresAt: now,
      });
    }
  }
}

async function activateSingleCourseAccess(
  payment: { _id: mongoose.Types.ObjectId; student: mongoose.Types.ObjectId },
  courseId: mongoose.Types.ObjectId,
  billingType: CoursePricingModel,
) {
  const now = new Date();
  const expiresAt =
    billingType === 'one_time' ? ONE_TIME_ACCESS_EXPIRES_AT : addCalendarMonth(now);

  let subscription = await Subscription.findOne({
    student: payment.student,
    course: courseId,
  }).sort({ updatedAt: -1 });

  if (subscription?.status === 'active' && subscription.billingType === 'one_time') {
    return subscription;
  }

  if (
    subscription &&
    subscription.status === 'active' &&
    subscription.billingType === 'one_time' &&
    billingType === 'one_time'
  ) {
    subscription.payment = payment._id;
    await subscription.save();
  } else if (
    subscription &&
    subscription.status === 'active' &&
    billingType === 'monthly' &&
    subscription.expiresAt > now
  ) {
    subscription.expiresAt = addCalendarMonth(subscription.expiresAt);
    subscription.payment = payment._id;
    await notifyUser(
      payment.student.toString(),
      'renewal_confirmed',
      'Renewal confirmed',
      'Your monthly subscription was extended by one calendar month from the previous expiry.',
      `renewal:${payment._id.toString()}`,
    );
    subscription.billingType = 'monthly';
    await subscription.save();
  } else if (subscription) {
    subscription.status = 'active';
    subscription.startsAt = now;
    subscription.expiresAt = expiresAt;
    subscription.payment = payment._id;
    subscription.billingType = billingType;
    await subscription.save();
  } else {
    subscription = await Subscription.create({
      student: payment.student,
      course: courseId,
      payment: payment._id,
      billingType,
      status: 'active',
      startsAt: now,
      expiresAt,
    });
  }

  await Enrollment.findOneAndUpdate(
    { student: payment.student, course: courseId },
    {
      $set: { status: 'active' },
      $setOnInsert: { enrolledAt: now },
    },
    { upsert: true },
  );

  return subscription;
}

function serializePayment(payment: {
  _id: { toString(): string };
  amount: number;
  currency: string;
  status: string;
  mode: string;
  verificationMethod?: string;
  phoneNumber: string;
  transactionReference?: string;
  checkoutRequestId?: string;
  mpesaReceiptNumber?: string;
  failureReason?: string;
  rejectionReason?: string;
  verifiedAt?: Date;
  paidAt?: Date;
  createdAt: Date;
  pricingModel?: string;
  selectedCourseIds?: Array<{ _id: { toString(): string }; title: string; slug: string; oneTimePriceKes?: number; monthlyPriceKes?: number }>;
  course?: { _id: { toString(): string }; title: string; slug: string; monthlyPriceKes?: number; oneTimePriceKes?: number } | null;
  student?: { _id: { toString(): string }; fullName: string; email: string; phoneNumber?: string } | null;
}) {
  const selectedCourses =
    payment.selectedCourseIds?.map((c) => ({
      id: c._id.toString(),
      title: c.title,
      slug: c.slug,
      oneTimePriceKes: c.oneTimePriceKes,
      monthlyPriceKes: c.monthlyPriceKes,
    })) ?? [];

  return {
    id: payment._id.toString(),
    amount: payment.amount,
    currency: payment.currency,
    status: payment.status,
    mode: payment.mode,
    pricingModel: payment.pricingModel ?? 'one_time',
    verificationMethod: payment.verificationMethod ?? 'none',
    phoneNumber: payment.phoneNumber,
    transactionReference: payment.transactionReference,
    checkoutRequestId: payment.checkoutRequestId,
    mpesaReceiptNumber: payment.mpesaReceiptNumber,
    failureReason: payment.failureReason,
    rejectionReason: payment.rejectionReason,
    verifiedAt: payment.verifiedAt?.toISOString(),
    paidAt: payment.paidAt?.toISOString(),
    createdAt: payment.createdAt.toISOString(),
    selectedCourseIds: selectedCourses.map((c) => c.id),
    courses: selectedCourses,
    course: payment.course
      ? {
          id: payment.course._id.toString(),
          title: payment.course.title,
          slug: payment.course.slug,
          monthlyPriceKes: payment.course.monthlyPriceKes,
          oneTimePriceKes: payment.course.oneTimePriceKes,
        }
      : null,
    student: payment.student
      ? {
          id: payment.student._id.toString(),
          fullName: payment.student.fullName,
          email: payment.student.email,
          phoneNumber: payment.student.phoneNumber,
        }
      : null,
  };
}

async function activateSubscriptionFromPayment(paymentId: string) {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new ApiError(404, 'Payment not found');
  }
  if (payment.status !== 'success') {
    throw new ApiError(400, 'Only verified successful payments can activate course access');
  }

  const billingType: CoursePricingModel = 'monthly';
  const courseIds = payment.selectedCourseIds?.length
    ? payment.selectedCourseIds
    : [payment.course];

  let primary = await Subscription.findOne({
    student: payment.student,
    course: courseIds[0],
  }).sort({ updatedAt: -1 });

  for (const courseId of courseIds) {
    const sub = await activateSingleCourseAccess(payment, courseId, billingType);
    if (!primary) {
      primary = sub;
    }
  }

  if (primary) {
    payment.subscription = primary._id;
    await payment.save();
  }

  return primary;
}

export async function initiateCoursePayment(
  studentId: string,
  input: { courseId?: string; courseIds?: string[]; phoneNumber: string },
  meta?: { ip?: string; userAgent?: string },
) {
  await assertMpesaRecipientConfigured();

  const student = await User.findById(studentId);
  if (!student || student.role !== 'student') {
    throw new ApiError(403, 'Only students can initiate course payments');
  }

  const courseIdList = normalizeCourseIdList(input);
  const { courses, amount, pricingModel } = await loadPurchasableCourses(studentId, courseIdList);
  const primary = courses[0];
  const courseObjectIds = courses.map((c) => c._id);
  const phoneNumber = normalizeMpesaPhone(input.phoneNumber);

  const manualOnly = !env.mpesa.liveEnabled;

  const payment = await Payment.create({
    student: studentId,
    course: primary._id,
    selectedCourseIds: courseObjectIds,
    pricingModel,
    amount,
    currency: primary.currency || 'KES',
    provider: 'mpesa',
    mode: 'manual',
    verificationMethod: manualOnly ? 'manual' : 'daraja',
    phoneNumber,
    status: 'pending',
  });

  await markPendingAccessForCourses(
    new mongoose.Types.ObjectId(studentId),
    payment._id,
    courseObjectIds,
    pricingModel,
  );

  if (manualOnly && !env.mpesa.testMode) {
    await writeAuditLog({
      actorId: studentId,
      action: 'payment.initiate.manual',
      resource: `payment:${payment._id.toString()}`,
      success: true,
      ip: meta?.ip,
      userAgent: meta?.userAgent,
      metadata: { courseIds: courseIdList, amount, pricingModel },
    });

    return {
      payment: serializePayment({
        _id: payment._id,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        mode: payment.mode,
        pricingModel: payment.pricingModel,
        phoneNumber: payment.phoneNumber,
        createdAt: payment.createdAt,
        course: {
          _id: primary._id,
          title: primary.title,
          slug: primary.slug,
          oneTimePriceKes: primary.oneTimePriceKes,
          monthlyPriceKes: primary.monthlyPriceKes,
        },
        selectedCourseIds: courses.map((c) => ({
          _id: c._id,
          title: c.title,
          slug: c.slug,
          oneTimePriceKes: c.oneTimePriceKes,
          monthlyPriceKes: c.monthlyPriceKes,
        })),
      }),
      mpesa: {
        mode: 'manual' as const,
        checkoutRequestId: '',
        customerMessage:
          'Pay via M-Pesa Send Money, then submit your transaction reference for Super Admin verification.',
        testMode: env.mpesa.testMode,
      },
    };
  }

  const stk = await initiateStkPush({
    amount,
    phoneNumber,
    accountReference: primary.slug.slice(0, 12),
    transactionDesc: 'DASI course',
  });

  payment.checkoutRequestId = stk.checkoutRequestId;
  payment.merchantRequestId = stk.merchantRequestId;
  payment.mode = stk.mode;
  await payment.save();

  await writeAuditLog({
    actorId: studentId,
    action: 'payment.initiate',
    resource: `payment:${payment._id.toString()}`,
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    metadata: { courseIds: courseObjectIds.map(String), mode: stk.mode, amount },
  });

  return {
    payment: serializePayment({
      _id: payment._id,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      mode: payment.mode,
      pricingModel: payment.pricingModel,
      phoneNumber: payment.phoneNumber,
      checkoutRequestId: payment.checkoutRequestId,
      mpesaReceiptNumber: payment.mpesaReceiptNumber,
      failureReason: payment.failureReason,
      paidAt: payment.paidAt,
      createdAt: payment.createdAt,
      course: {
        _id: primary._id,
        title: primary.title,
        slug: primary.slug,
        oneTimePriceKes: primary.oneTimePriceKes,
        monthlyPriceKes: primary.monthlyPriceKes,
      },
      selectedCourseIds: courses.map((c) => ({
        _id: c._id,
        title: c.title,
        slug: c.slug,
        oneTimePriceKes: c.oneTimePriceKes,
        monthlyPriceKes: c.monthlyPriceKes,
      })),
      student: null,
    }),
    mpesa: {
      mode: stk.mode,
      checkoutRequestId: stk.checkoutRequestId,
      customerMessage: stk.customerMessage,
      testMode: stk.mode === 'test',
    },
  };
}

/**
 * Public M-Pesa callbacks cannot activate access.
 * Daraja confirmation is not implemented, so the body is ignored.
 */
export async function processMpesaCallback(_body: unknown) {
  return {
    activated: false,
    ignored: true,
  };
}


/**
 * Labelled TEST MODE completion — simulates a verified Safaricom success callback.
 * Disabled when live M-Pesa mode is enabled. Never invents success from the browser alone;
 * the server verifies the pending payment record and amount.
 */
export async function completeTestPayment(
  paymentId: string,
  studentId: string,
  meta?: { ip?: string; userAgent?: string },
) {
  if (!env.mpesa.testMode) {
    throw new ApiError(403, 'Test payment completion is disabled when live M-Pesa is configured');
  }

  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new ApiError(404, 'Payment not found');
  }
  if (payment.student.toString() !== studentId) {
    throw new ApiError(403, 'You can only complete your own test payments');
  }
  if (payment.mode !== 'test') {
    throw new ApiError(400, 'Only test-mode payments can use the test completion endpoint');
  }
  if (payment.status === 'success') {
    return {
      alreadyProcessed: true,
      payment: serializePayment({
        _id: payment._id,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        mode: payment.mode,
        phoneNumber: payment.phoneNumber,
        checkoutRequestId: payment.checkoutRequestId,
        mpesaReceiptNumber: payment.mpesaReceiptNumber,
        failureReason: payment.failureReason,
        paidAt: payment.paidAt,
        createdAt: payment.createdAt,
      }),
    };
  }
  if (payment.status === 'failed' || payment.status === 'rejected') {
    throw new ApiError(400, 'This payment can no longer be completed');
  }
  if (!payment.checkoutRequestId) {
    throw new ApiError(400, 'Only isolated test payments can be completed this way');
  }

  payment.status = 'success';
  payment.mpesaReceiptNumber = `TEST${Date.now().toString().slice(-8)}`;
  payment.paidAt = new Date();
  await payment.save();
  await activateSubscriptionFromPayment(payment._id.toString());

  await writeAuditLog({
    actorId: studentId,
    action: 'payment.test_complete',
    resource: `payment:${paymentId}`,
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
  });

  const refreshed = await Payment.findById(paymentId)
    .populate<{ course: { _id: mongoose.Types.ObjectId; title: string; slug: string } }>(
      'course',
      'title slug',
    )
    .lean();

  return {
    alreadyProcessed: false,
    payment: serializePayment(refreshed as never),
    notice:
      'TEST MODE: subscription activated after server-side verified test callback. Not a real M-Pesa charge.',
  };
}

export async function markTestPaymentFailed(paymentId: string, studentId: string) {
  if (!env.mpesa.testMode) {
    throw new ApiError(403, 'Test payment controls are disabled when live M-Pesa is configured');
  }
  const payment = await Payment.findById(paymentId);
  if (!payment || payment.student.toString() !== studentId) {
    throw new ApiError(404, 'Payment not found');
  }
  if (payment.status !== 'pending') {
    throw new ApiError(400, 'Only pending payments can be marked failed');
  }

  payment.status = 'failed';
  payment.failureReason = 'TEST MODE: simulated payment failure';
  await payment.save();

  return { success: false };
}

export async function listStudentPayments(studentId: string) {
  const payments = await Payment.find({ student: studentId })
    .sort({ createdAt: -1 })
    .populate<{ course: { _id: mongoose.Types.ObjectId; title: string; slug: string } }>(
      'course',
      'title slug oneTimePriceKes monthlyPriceKes',
    )
    .populate<{
      selectedCourseIds: Array<{
        _id: mongoose.Types.ObjectId;
        title: string;
        slug: string;
        oneTimePriceKes?: number;
        monthlyPriceKes?: number;
      }>;
    }>('selectedCourseIds', 'title slug oneTimePriceKes monthlyPriceKes')
    .lean();
  return payments.map((p) => serializePayment(p as never));
}

export async function listStudentSubscriptions(studentId: string) {
  await Subscription.updateMany(
    {
      student: studentId,
      status: 'active',
      billingType: { $ne: 'one_time' },
      expiresAt: { $lte: new Date() },
    },
    { $set: { status: 'expired' } },
  );

  const subscriptions = await Subscription.find({ student: studentId })
    .sort({ updatedAt: -1 })
    .populate<{ course: { _id: mongoose.Types.ObjectId; title: string; slug: string; monthlyPriceKes: number } }>(
      'course',
      'title slug monthlyPriceKes',
    )
    .lean();

  return subscriptions.map((s) => ({
    id: s._id.toString(),
    status: s.status,
    startsAt: s.startsAt.toISOString(),
    expiresAt: s.expiresAt.toISOString(),
    paymentId: s.payment?.toString(),
    billingType: s.billingType,
    course: s.course
      ? {
          id: s.course._id.toString(),
          title: s.course.title,
          slug: s.course.slug,
          monthlyPriceKes: s.course.monthlyPriceKes,
        }
      : null,
  }));
}

export async function getStudentBillingDashboard(studentId: string) {
  const [courses, subscriptions, payments] = await Promise.all([
    Course.find({ status: 'published' }).sort({ title: 1 }).lean(),
    listStudentSubscriptions(studentId),
    listStudentPayments(studentId),
  ]);

  const accessByCourse = await Promise.all(
    courses.map(async (course) => {
      const access = await evaluateCourseAccess(studentId, course._id);
      return {
        course: {
          id: course._id.toString(),
          title: course.title,
          slug: course.slug,
          description: course.description,
          duration: course.duration,
          level: course.level,
          pricingModel: course.pricingModel,
          oneTimePriceKes: course.oneTimePriceKes,
          monthlyPriceKes: course.monthlyPriceKes,
          priceKes: courseUnitPriceKes(course),
          learningOutcomes: course.learningOutcomes,
          topics: course.topics,
          contentOverview: course.contentOverview,
        },
        access,
      };
    }),
  );

  return {
    mpesaMode: env.mpesa.testMode ? 'test' : 'live',
    courses: accessByCourse,
    subscriptions,
    payments,
    activeSubscriptions: subscriptions.filter((s) => s.status === 'active'),
    pendingPayments: payments.filter((p) => p.status === 'pending'),
  };
}

export async function listAdminPayments() {
  const payments = await Payment.find({})
    .sort({ createdAt: -1 })
    .limit(200)
    .populate<{ course: { _id: mongoose.Types.ObjectId; title: string; slug: string } }>(
      'course',
      'title slug oneTimePriceKes monthlyPriceKes',
    )
    .populate<{
      selectedCourseIds: Array<{
        _id: mongoose.Types.ObjectId;
        title: string;
        slug: string;
        oneTimePriceKes?: number;
        monthlyPriceKes?: number;
      }>;
    }>('selectedCourseIds', 'title slug oneTimePriceKes monthlyPriceKes')
    .populate<{ student: { _id: mongoose.Types.ObjectId; fullName: string; email: string } }>(
      'student',
      'fullName email phoneNumber',
    )
    .lean();
  return payments.map((p) => serializePayment(p as never));
}

export async function listAdminSubscriptions() {
  await Subscription.updateMany(
    {
      status: 'active',
      billingType: { $ne: 'one_time' },
      expiresAt: { $lte: new Date() },
    },
    { $set: { status: 'expired' } },
  );
  const subscriptions = await Subscription.find({})
    .sort({ updatedAt: -1 })
    .limit(200)
    .populate<{ course: { _id: mongoose.Types.ObjectId; title: string; slug: string } }>(
      'course',
      'title slug',
    )
    .populate<{ student: { _id: mongoose.Types.ObjectId; fullName: string; email: string } }>(
      'student',
      'fullName email',
    )
    .lean();

  return subscriptions.map((s) => ({
    id: s._id.toString(),
    status: s.status,
    startsAt: s.startsAt.toISOString(),
    expiresAt: s.expiresAt.toISOString(),
    paymentId: s.payment?.toString(),
    course: s.course
      ? { id: s.course._id.toString(), title: s.course.title, slug: s.course.slug }
      : null,
    student: s.student
      ? {
          id: s.student._id.toString(),
          fullName: s.student.fullName,
          email: s.student.email,
        }
      : null,
  }));
}

export async function listAdminEnrolments() {
  const enrolments = await Enrollment.find({})
    .sort({ enrolledAt: -1 })
    .limit(200)
    .populate<{ course: { _id: mongoose.Types.ObjectId; title: string; slug: string } }>(
      'course',
      'title slug',
    )
    .populate<{ student: { _id: mongoose.Types.ObjectId; fullName: string; email: string } }>(
      'student',
      'fullName email',
    )
    .lean();

  return enrolments.map((e) => ({
    id: e._id.toString(),
    status: e.status,
    enrolledAt: e.enrolledAt.toISOString(),
    course: e.course
      ? { id: e.course._id.toString(), title: e.course.title, slug: e.course.slug }
      : null,
    student: e.student
      ? {
          id: e.student._id.toString(),
          fullName: e.student.fullName,
          email: e.student.email,
        }
      : null,
  }));
}

export async function listRegisteredStudents() {
  const students = await User.find({ role: 'student' })
    .sort({ createdAt: -1 })
    .select('fullName email phoneNumber status createdAt lastLoginAt')
    .lean();
  return students.map((s) => ({
    id: s._id.toString(),
    fullName: s.fullName,
    email: s.email,
    phoneNumber: s.phoneNumber,
    status: s.status,
    createdAt: s.createdAt.toISOString(),
    lastLoginAt: s.lastLoginAt?.toISOString(),
  }));
}

export async function getRevenueSummary() {
  const [successPayments, activeSubs, pendingPayments, failedPayments, rejectedPayments] =
    await Promise.all([
      Payment.find({ status: 'success' }).lean(),
      Subscription.countDocuments({ status: 'active', expiresAt: { $gt: new Date() } }),
      Payment.countDocuments({ status: 'pending' }),
      Payment.countDocuments({ status: 'failed' }),
      Payment.countDocuments({ status: 'rejected' }),
    ]);

  const revenueKes = successPayments.reduce((sum, p) => sum + p.amount, 0);
  return {
    revenueKes,
    successfulPayments: successPayments.length,
    activeSubscriptions: activeSubs,
    pendingPayments,
    failedPayments,
    rejectedPayments,
    mpesaMode: env.mpesa.testMode ? 'test' : 'live',
    manualRecipient: await resolveRecipientForSummary(),
    verificationLabel: env.mpesa.liveEnabled
      ? 'Daraja callback verification available'
      : 'Manual verification — administrator must verify M-Pesa transaction references',
  };
}

async function resolveRecipientForSummary(): Promise<string | null> {
  const { resolveMpesaRecipient } = await import('../institution/billingPolicy');
  return resolveMpesaRecipient();
}

/**
 * Public payment-first registration: create student (or reuse existing email/phone),
 * create pending manual payment. Does NOT activate subscription.
 */
export async function registerAndPay(
  input: {
    fullName: string;
    email: string;
    phoneNumber: string;
    password: string;
    courseId?: string;
    courseIds?: string[];
  },
  meta?: { ip?: string; userAgent?: string },
) {
  const { assertPublicRegistrationOpen } = await import('../institution/billingPolicy');
  await assertPublicRegistrationOpen();
  await assertMpesaRecipientConfigured();

  const email = input.email.toLowerCase().trim();
  const phoneNumber = normalizeMpesaPhone(input.phoneNumber);
  const courseIdList = normalizeCourseIdList(input);

  let user = await User.findOne({ $or: [{ email }, { phoneNumber }] }).select('+passwordHash');
  let created = false;

  if (user) {
    if (user.role !== 'student') {
      throw new ApiError(409, 'This account cannot use student course registration');
    }
    const { verifyPassword } = await import('../../utils/password');
    const ok = await verifyPassword(input.password, user.passwordHash);
    if (!ok) {
      throw new ApiError(
        409,
        'An account with this email or phone already exists. Sign in, then pay from your dashboard, or use the correct password to continue registration payment.',
      );
    }
    if (!user.phoneNumber) {
      user.phoneNumber = phoneNumber;
      await user.save();
    }
  } else {
    const { hashPassword } = await import('../../utils/password');
    user = await User.create({
      fullName: input.fullName.trim(),
      email,
      phoneNumber,
      passwordHash: await hashPassword(input.password),
      role: 'student',
      status: 'active',
      isEmailVerified: false,
    });
    created = true;
  }

  const { courses, amount, pricingModel } = await loadPurchasableCourses(
    user._id.toString(),
    courseIdList,
  );
  const primary = courses[0];
  const courseObjectIds = courses.map((c) => c._id);

  const payment = await Payment.create({
    student: user._id,
    course: primary._id,
    selectedCourseIds: courseObjectIds,
    pricingModel,
    amount,
    currency: primary.currency || 'KES',
    provider: 'mpesa',
    mode: 'manual',
    verificationMethod: 'manual',
    phoneNumber,
    status: 'pending',
  });

  await markPendingAccessForCourses(user._id, payment._id, courseObjectIds, pricingModel);

  await notifyUser(
    user._id.toString(),
    'registration_completed',
    'Registration recorded',
    'Your account is ready. Course access stays locked until Super Admin verifies your M-Pesa payment.',
  );
  await notifyUser(
    user._id.toString(),
    'payment_pending',
    'Payment pending',
    'Send the monthly subscription total by M-Pesa and submit the transaction reference.',
  );

  await writeAuditLog({
    actorId: user._id.toString(),
    action: created ? 'payment.register_and_pay.create' : 'payment.register_and_pay.existing',
    resource: `payment:${payment._id.toString()}`,
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    metadata: { courseIds: courseObjectIds.map(String), amount, mode: 'manual', pricingModel },
  });

  return {
    accountCreated: created,
    student: user.toSafeObject(),
    payment: serializePayment({
      _id: payment._id,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      mode: payment.mode,
      pricingModel: payment.pricingModel,
      verificationMethod: payment.verificationMethod,
      phoneNumber: payment.phoneNumber,
      createdAt: payment.createdAt,
      course: {
        _id: primary._id,
        title: primary.title,
        slug: primary.slug,
        oneTimePriceKes: primary.oneTimePriceKes,
        monthlyPriceKes: primary.monthlyPriceKes,
      },
      selectedCourseIds: courses.map((c) => ({
        _id: c._id,
        title: c.title,
        slug: c.slug,
        oneTimePriceKes: c.oneTimePriceKes,
        monthlyPriceKes: c.monthlyPriceKes,
      })),
      student: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
      },
    }),
    selectedCourses: courses.map((c) => ({
      id: c._id.toString(),
      title: c.title,
      priceKes: courseUnitPriceKes(c),
    })),
    instructions: getManualPaymentInstructions(),
    nextStep:
      'Pay via M-Pesa Send Money for the total amount shown, then submit your transaction reference. Super Admin will verify before course access is unlocked.',
  };
}

export async function submitTransactionReference(
  input: { paymentId: string; transactionReference: string },
  studentId: string,
  meta?: { ip?: string; userAgent?: string },
) {
  await assertMpesaRecipientConfigured();
  const payment = await Payment.findById(input.paymentId);
  if (!payment) {
    throw new ApiError(404, 'Payment not found');
  }
  if (payment.status !== 'pending') {
    throw new ApiError(400, 'Only pending payments can accept a transaction reference');
  }

  if (payment.student.toString() !== studentId) {
    throw new ApiError(403, 'You can only submit a transaction reference for your own payment');
  }
  const student = await User.findById(payment.student);
  if (!student || student.role !== 'student') {
    throw new ApiError(403, 'Payment details do not match this registration');
  }

  const ref = input.transactionReference.trim().toUpperCase();
  const duplicate = await Payment.findOne({
    transactionReference: ref,
    _id: { $ne: payment._id },
  });
  if (duplicate) {
    throw new ApiError(409, 'This transaction reference was already submitted');
  }

  payment.transactionReference = ref;
  try {
    await payment.save();
  } catch (error) {
    const code = typeof error === 'object' && error && 'code' in error ? error.code : undefined;
    if (code === 11000) {
      throw new ApiError(409, 'This transaction reference was already submitted');
    }
    throw error;
  }

  await writeAuditLog({
    actorId: student._id.toString(),
    action: 'payment.transaction_reference.submitted',
    resource: `payment:${payment._id.toString()}`,
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    metadata: { transactionReference: ref },
  });

  return {
    payment: serializePayment({
      _id: payment._id,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      mode: payment.mode,
      verificationMethod: payment.verificationMethod,
      phoneNumber: payment.phoneNumber,
      transactionReference: payment.transactionReference,
      createdAt: payment.createdAt,
    }),
    message:
      'Transaction reference recorded. Payment remains pending until an authorised administrator verifies it. You can sign in now, but course materials stay locked.',
  };
}

export async function adminVerifyManualPayment(
  paymentId: string,
  adminId: string,
  meta?: {
    ip?: string;
    userAgent?: string;
    note?: string;
    confirmAccessGrant?: boolean;
    transactionReference?: string;
    amountKes?: number;
  },
) {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new ApiError(404, 'Payment not found');
  }
  if (payment.status === 'success') {
    return { alreadyProcessed: true, paymentId };
  }
  if (payment.status === 'rejected' || payment.status === 'failed') {
    throw new ApiError(400, 'Rejected or failed payments cannot be verified');
  }
  if (!payment.transactionReference && payment.mode === 'manual') {
    throw new ApiError(400, 'Student must submit an M-Pesa transaction reference before verification');
  }
  if (meta?.confirmAccessGrant !== true) {
    throw new ApiError(400, 'Confirm that this verification grants course access');
  }
  const typedReference = meta.transactionReference?.trim().toUpperCase();
  if (!typedReference || typedReference !== (payment.transactionReference ?? '').toUpperCase()) {
    throw new ApiError(400, 'Transaction reference does not match the submitted M-Pesa code');
  }
  if (typeof meta.amountKes !== 'number' || meta.amountKes !== payment.amount) {
    throw new ApiError(400, 'Amount does not match this payment');
  }

  const previousStatus = payment.status;
  payment.status = 'success';
  payment.mpesaReceiptNumber = payment.transactionReference || payment.mpesaReceiptNumber;
  payment.verifiedBy = new mongoose.Types.ObjectId(adminId);
  payment.verifiedAt = new Date();
  payment.paidAt = payment.verifiedAt;
  payment.verificationMethod = 'manual';
  if (meta?.note) payment.verificationNote = meta.note;
  await payment.save();

  await activateSubscriptionFromPayment(payment._id.toString());

  await notifyUser(
    payment.student.toString(),
    'payment_verified',
    'Payment verified',
    'Super Admin verified your payment. Monthly course access is active until the expiry date.',
  );
  await notifyUser(
    payment.student.toString(),
    'subscription_activated',
    'Subscription activated',
    'Your monthly subscription is active from the verification date for one calendar month, or extended if you renewed early.',
  );

  await writeAuditLog({
    actorId: adminId,
    action: 'payment.manual_verify',
    resource: `payment:${paymentId}`,
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    metadata: {
      previousStatus,
      studentId: payment.student.toString(),
      transactionReference: payment.transactionReference,
      typedTransactionReference: typedReference,
      note: meta?.note,
      amount: payment.amount,
      confirmAccessGrant: true,
    },
  });

  return { alreadyProcessed: false, paymentId, status: 'success' };
}

export async function adminRejectManualPayment(
  paymentId: string,
  adminId: string,
  reason: string,
  meta?: { ip?: string; userAgent?: string },
) {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new ApiError(404, 'Payment not found');
  }
  if (payment.status === 'success') {
    throw new ApiError(400, 'Successful payments cannot be rejected');
  }

  payment.status = 'rejected';
  payment.rejectionReason = reason;
  payment.verifiedBy = new mongoose.Types.ObjectId(adminId);
  payment.verifiedAt = new Date();
  await payment.save();

  const courseIds = payment.selectedCourseIds?.length
    ? payment.selectedCourseIds
    : [payment.course];
  await Subscription.updateMany(
    { student: payment.student, course: { $in: courseIds }, status: 'pending' },
    { $set: { status: 'unpaid' } },
  );

  await notifyUser(
    payment.student.toString(),
    'payment_rejected',
    'Payment rejected',
    reason || 'Super Admin could not verify this M-Pesa reference. Course access was not granted.',
  );

  await writeAuditLog({
    actorId: adminId,
    action: 'payment.manual_reject',
    resource: `payment:${paymentId}`,
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    metadata: { reason },
  });

  return { paymentId, status: 'rejected' };
}

export async function updateCoursePricing(
  courseId: string,
  input: {
    title?: string;
    oneTimePriceKes?: number;
    monthlyPriceKes?: number;
    pricingModel?: 'one_time' | 'monthly';
    description?: string;
    status?: 'draft' | 'published' | 'archived';
    duration?: string;
    level?: 'Beginner' | 'Intermediate' | 'Advanced';
  },
  adminId: string,
) {
  const course = await Course.findById(courseId);
  if (!course) {
    throw new ApiError(404, 'Course not found');
  }
  if (input.title !== undefined) course.title = input.title;
  if (input.oneTimePriceKes !== undefined) course.oneTimePriceKes = input.oneTimePriceKes;
  if (input.monthlyPriceKes !== undefined) course.monthlyPriceKes = input.monthlyPriceKes;
  if (input.pricingModel !== undefined) course.pricingModel = input.pricingModel;
  if (input.description !== undefined) course.description = input.description;
  if (input.status !== undefined) course.status = input.status;
  if (input.duration !== undefined) course.duration = input.duration;
  if (input.level !== undefined) course.level = input.level;
  await course.save();

  await writeAuditLog({
    actorId: adminId,
    action: 'course.pricing.update',
    resource: `course:${courseId}`,
    success: true,
    metadata: { ...input },
  });

  return {
    id: course._id.toString(),
    title: course.title,
    slug: course.slug,
    pricingModel: course.pricingModel,
    oneTimePriceKes: course.oneTimePriceKes,
    monthlyPriceKes: course.monthlyPriceKes,
    description: course.description,
    status: course.status,
    duration: course.duration,
    level: course.level,
    isOfficialCatalogue: course.isOfficialCatalogue,
  };
}

export async function listAdminCourses() {
  const { officialCatalogueFilter } = await import('../courses/courseService');
  const courses = await Course.find(officialCatalogueFilter()).sort({ title: 1 }).lean();
  return courses.map((c) => ({
    id: c._id.toString(),
    title: c.title,
    slug: c.slug,
    description: c.description,
    pricingModel: c.pricingModel,
    oneTimePriceKes: c.oneTimePriceKes,
    monthlyPriceKes: c.monthlyPriceKes,
    currency: c.currency,
    status: c.status,
    duration: c.duration,
    level: c.level,
    isOfficialCatalogue: c.isOfficialCatalogue,
    teacherIds: (c.teacherIds ?? []).map((id) => id.toString()),
  }));
}

