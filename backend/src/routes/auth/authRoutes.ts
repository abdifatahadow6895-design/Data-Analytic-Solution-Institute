import { Router } from 'express';
import {
  completeInitialSuperAdmin,
  forgotPassword,
  initialSuperAdminAvailability,
  previewInitialSuperAdmin,
  login,
  logout,
  me,
  refresh,
  register,
  registerTeacherAccount,
  resetPassword,
} from '../../controllers/auth/authController';
import { authenticate } from '../../middleware/auth';
import { rejectRoleAssignment } from '../../middleware/rejectRoleAssignment';
import {
  forgotPasswordRateLimit,
  initialSuperAdminSetupRateLimit,
  loginRateLimit,
  refreshRateLimit,
  registerRateLimit,
  resetPasswordRateLimit,
} from '../../middleware/rateLimit';
import { validateBody } from '../../middleware/validate';
import {
  forgotPasswordSchema,
  loginSchema,
  registerStudentSchema,
  registerTeacherSchema,
  initialSuperAdminPreviewSchema,
  initialSuperAdminSetupSchema,
  resetPasswordSchema,
} from '../../validators/auth/authValidators';

const router = Router();

router.post(
  '/register',
  registerRateLimit,
  rejectRoleAssignment,
  validateBody(registerStudentSchema),
  register,
);
router.post(
  '/register-teacher',
  registerRateLimit,
  rejectRoleAssignment,
  validateBody(registerTeacherSchema),
  registerTeacherAccount,
);
router.post('/login', loginRateLimit, validateBody(loginSchema), login);
router.post('/refresh', refreshRateLimit, refresh);
router.post('/logout', logout);
router.get('/me', authenticate, me);
router.post(
  '/forgot-password',
  forgotPasswordRateLimit,
  validateBody(forgotPasswordSchema),
  forgotPassword,
);
router.post(
  '/reset-password',
  resetPasswordRateLimit,
  validateBody(resetPasswordSchema),
  resetPassword,
);
router.get(
  '/initial-super-admin/availability',
  initialSuperAdminSetupRateLimit,
  initialSuperAdminAvailability,
);
router.post(
  '/initial-super-admin/preview',
  initialSuperAdminSetupRateLimit,
  validateBody(initialSuperAdminPreviewSchema),
  previewInitialSuperAdmin,
);
router.post(
  '/initial-super-admin',
  initialSuperAdminSetupRateLimit,
  rejectRoleAssignment,
  validateBody(initialSuperAdminSetupSchema),
  completeInitialSuperAdmin,
);

export default router;
