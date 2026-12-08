import { Router } from 'express';
import {
  getInstitutionSettingsHandler,
  updateInstitutionSettingsHandler,
} from '../../controllers/institution/siteController';
import { getDashboard, listAuditLogs } from '../../controllers/super-admin/dashboardController';
import {
  approveTeacher,
  listTeachers,
  rejectTeacher,
} from '../../controllers/super-admin/teacherController';
import { authenticate, authorize } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { updateSiteSettingsSchema } from '../../validators/institution/settingsValidators';
import { reviewTeacherSchema } from '../../validators/auth/authValidators';

const router = Router();

// All Super Admin routes require authentication + SUPER_ADMIN role (deny by default).
router.use(authenticate);
router.use(authorize('super_admin'));

router.get('/dashboard', getDashboard);
router.get('/audit', listAuditLogs);
router.get('/teachers', listTeachers);
router.post('/teachers/:id/approve', validateBody(reviewTeacherSchema), approveTeacher);
router.post('/teachers/:id/reject', validateBody(reviewTeacherSchema), rejectTeacher);
router.get('/settings', getInstitutionSettingsHandler);
router.patch('/settings', validateBody(updateSiteSettingsSchema), updateInstitutionSettingsHandler);

export default router;
