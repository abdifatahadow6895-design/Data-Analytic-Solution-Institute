import type { Response } from 'express';
import type { AuthRequest } from '../../types';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiError } from '../../utils/ApiError';
import {
  adminRejectManualPayment,
  adminVerifyManualPayment,
  completeTestPayment,
  getManualPaymentInstructions,
  getRevenueSummary,
  getStudentBillingDashboard,
  initiateCoursePayment,
  listAdminCourses,
  listAdminEnrolments,
  listAdminPayments,
  listAdminSubscriptions,
  listRegisteredStudents,
  listStudentPayments,
  listStudentSubscriptions,
  markTestPaymentFailed,
  processMpesaCallback,
  registerAndPay,
  submitTransactionReference,
  updateCoursePricing,
} from '../../services/payments/paymentService';
import { env } from '../../config/env';

function requireUser(req: AuthRequest) {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  return req.user;
}

function meta(req: AuthRequest) {
  return { ip: req.ip, userAgent: req.get('user-agent') ?? undefined };
}

function paramId(value: string | string[] | undefined): string {
  const id = Array.isArray(value) ? value[0] : value;
  if (!id) throw new ApiError(400, 'Id is required');
  return id;
}

export const studentDashboard = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const data = await getStudentBillingDashboard(user.id);
  res.status(200).json({ success: true, message: 'Student billing dashboard', data });
});

export const studentPayments = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const payments = await listStudentPayments(user.id);
  res.status(200).json({ success: true, message: 'Payment history', data: { payments } });
});

export const studentSubscriptions = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const subscriptions = await listStudentSubscriptions(user.id);
  res.status(200).json({ success: true, message: 'Subscriptions', data: { subscriptions } });
});

export const initiatePayment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const result = await initiateCoursePayment(user.id, req.body, meta(req));
  res.status(201).json({
    success: true,
    message: 'Payment initiated',
    data: result,
  });
});

export const registerAndPayHandler = asyncHandler(async (req, res: Response) => {
  const result = await registerAndPay(req.body, {
    ip: req.ip,
    userAgent: req.get('user-agent') ?? undefined,
  });
  res.status(201).json({
    success: true,
    message: 'Registration recorded. Complete M-Pesa payment and submit your transaction reference.',
    data: result,
  });
});

export const submitTransactionReferenceHandler = asyncHandler(async (req, res: Response) => {
  const result = await submitTransactionReference(
    {
      paymentId: req.body.paymentId,
      transactionReference: req.body.transactionReference,
      email: req.body.email,
      phoneNumber: req.body.phoneNumber,
    },
    {
      ip: req.ip,
      userAgent: req.get('user-agent') ?? undefined,
    },
  );
  res.status(200).json({
    success: true,
    message: result.message,
    data: result,
  });
});

export const mpesaCallback = asyncHandler(async (req, res: Response) => {
  const result = await processMpesaCallback(req.body);
  res.status(200).json({
    ResultCode: 0,
    ResultDesc: 'Accepted',
    data: result,
  });
});

export const testCompletePayment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const result = await completeTestPayment(req.body.paymentId, user.id, meta(req));
  res.status(200).json({
    success: true,
    message: 'Test payment verified on server',
    data: result,
  });
});

export const testFailPayment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const result = await markTestPaymentFailed(req.body.paymentId, user.id);
  res.status(200).json({
    success: true,
    message: 'Test payment marked failed',
    data: result,
  });
});

export const mpesaStatus = asyncHandler(async (_req, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'M-Pesa integration status',
    data: {
      mode: env.mpesa.liveEnabled ? 'live' : 'manual',
      liveEnabled: env.mpesa.liveEnabled,
      manualRecipient: env.mpesa.manualRecipient,
      instructions: getManualPaymentInstructions(),
      notice: env.mpesa.liveEnabled
        ? 'Live M-Pesa Daraja STK push is enabled alongside manual Send Money verification.'
        : 'MANUAL VERIFICATION: Students pay via M-Pesa Send Money. Administrators verify transaction references before course access is unlocked. Daraja credentials are not fully configured.',
    },
  });
});

export const adminPayments = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const payments = await listAdminPayments();
  res.status(200).json({ success: true, message: 'Payments', data: { payments } });
});

export const adminSubscriptions = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const subscriptions = await listAdminSubscriptions();
  res.status(200).json({ success: true, message: 'Subscriptions', data: { subscriptions } });
});

export const adminEnrolments = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const enrolments = await listAdminEnrolments();
  res.status(200).json({ success: true, message: 'Enrolments', data: { enrolments } });
});

export const adminRevenue = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const summary = await getRevenueSummary();
  res.status(200).json({ success: true, message: 'Revenue summary', data: summary });
});

export const adminStudents = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const students = await listRegisteredStudents();
  res.status(200).json({ success: true, message: 'Registered students', data: { students } });
});

export const adminVerifyPayment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const result = await adminVerifyManualPayment(paramId(req.params.id), user.id, {
    ...meta(req),
    note: req.body?.note,
  });
  res.status(200).json({
    success: true,
    message: 'Payment verified. Subscription activated.',
    data: result,
  });
});

export const adminRejectPayment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const result = await adminRejectManualPayment(
    paramId(req.params.id),
    user.id,
    req.body.reason,
    meta(req),
  );
  res.status(200).json({
    success: true,
    message: 'Payment rejected',
    data: result,
  });
});

export const adminCourses = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const courses = await listAdminCourses();
  res.status(200).json({ success: true, message: 'Courses', data: { courses } });
});

export const adminUpdateCourse = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const course = await updateCoursePricing(paramId(req.params.id), req.body, user.id);
  res.status(200).json({
    success: true,
    message: 'Course pricing updated',
    data: { course },
  });
});
