import { Router } from 'express';
import {
  adminCourses,
  adminEnrolments,
  adminPayments,
  adminRejectPayment,
  adminRevenue,
  adminStudents,
  adminSubscriptions,
  adminUpdateCourse,
  adminUpdatePackage,
  adminVerifyPayment,
  initiatePayment,
  mpesaCallback,
  mpesaStatus,
  registerAndPayHandler,
  studentDashboard,
  studentPayments,
  studentSubscriptions,
  submitTransactionReferenceHandler,
  testCompletePayment,
  testFailPayment,
} from '../../controllers/payments/paymentController';
import { authenticate, authorize } from '../../middleware/auth';
import { registerAndPayRateLimit, submitReferenceRateLimit } from '../../middleware/rateLimit';
import { validateBody } from '../../middleware/validate';
import {
  adminRejectPaymentSchema,
  adminVerifyPaymentSchema,
  initiatePaymentSchema,
  registerAndPaySchema,
  submitTransactionReferenceSchema,
  testPaymentActionSchema,
  updateCoursePricingSchema,
  updatePackageSchema,
} from '../../validators/payments/paymentValidators';
import { z } from 'zod';

const router = Router();

router.get('/mpesa/status', mpesaStatus);
router.post('/mpesa/callback', mpesaCallback);

/** Public payment-first registration */
router.post(
  '/register-and-pay',
  registerAndPayRateLimit,
  validateBody(registerAndPaySchema),
  registerAndPayHandler,
);
router.post(
  '/submit-reference',
  submitReferenceRateLimit,
  validateBody(
    submitTransactionReferenceSchema.extend({
      email: z.string().trim().email(),
      phoneNumber: z.string().trim().min(10).max(15),
    }),
  ),
  submitTransactionReferenceHandler,
);

router.get('/student/dashboard', authenticate, authorize('student'), studentDashboard);
router.get('/student/history', authenticate, authorize('student'), studentPayments);
router.get('/student/subscriptions', authenticate, authorize('student'), studentSubscriptions);
router.post(
  '/student/initiate',
  authenticate,
  authorize('student'),
  validateBody(initiatePaymentSchema),
  initiatePayment,
);
router.post(
  '/student/test-complete',
  authenticate,
  authorize('student'),
  validateBody(testPaymentActionSchema),
  testCompletePayment,
);
router.post(
  '/student/test-fail',
  authenticate,
  authorize('student'),
  validateBody(testPaymentActionSchema),
  testFailPayment,
);

/** Super Admin management endpoints (sole management authority) */
router.get('/manage/list', authenticate, authorize('super_admin'), adminPayments);
router.get('/manage/subscriptions', authenticate, authorize('super_admin'), adminSubscriptions);
router.get('/manage/enrolments', authenticate, authorize('super_admin'), adminEnrolments);
router.get('/manage/revenue', authenticate, authorize('super_admin'), adminRevenue);
router.get('/manage/students', authenticate, authorize('super_admin'), adminStudents);
router.get('/manage/courses', authenticate, authorize('super_admin'), adminCourses);
router.patch(
  '/manage/package',
  authenticate,
  authorize('super_admin'),
  validateBody(updatePackageSchema),
  adminUpdatePackage,
);
router.patch(
  '/manage/courses/:id',
  authenticate,
  authorize('super_admin'),
  validateBody(updateCoursePricingSchema),
  adminUpdateCourse,
);
router.post(
  '/manage/:id/verify',
  authenticate,
  authorize('super_admin'),
  validateBody(adminVerifyPaymentSchema),
  adminVerifyPayment,
);
router.post(
  '/manage/:id/reject',
  authenticate,
  authorize('super_admin'),
  validateBody(adminRejectPaymentSchema),
  adminRejectPayment,
);

export default router;
