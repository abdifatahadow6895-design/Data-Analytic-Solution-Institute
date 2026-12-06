import { Router } from 'express';
import {
  forgotPassword,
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
  loginRateLimit,
  registerRateLimit,
} from '../../middleware/rateLimit';
import { validateBody } from '../../middleware/validate';
import {
  forgotPasswordSchema,
  loginSchema,
  registerStudentSchema,
  registerTeacherSchema,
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
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', authenticate, me);
router.post(
  '/forgot-password',
  forgotPasswordRateLimit,
  validateBody(forgotPasswordSchema),
  forgotPassword,
);
router.post('/reset-password', validateBody(resetPasswordSchema), resetPassword);

export default router;
