import { Router } from 'express';
import {
  cancelSession,
  createCourseHandler,
  createSession,
  formOptions,
  joinSession,
  listCourseOptions,
  listSessions,
  removeSession,
  updateSession,
} from '../../controllers/live-sessions/liveSessionController';
import { authenticate, authorize } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import {
  createCourseSchema,
  createLiveSessionSchema,
  updateLiveSessionSchema,
} from '../../validators/live-sessions/liveSessionValidators';

const router = Router();

router.use(authenticate);

router.get('/', authorize('super_admin', 'teacher', 'student'), listSessions);
router.get('/form-options', authorize('super_admin'), formOptions);
router.post('/', authorize('super_admin'), validateBody(createLiveSessionSchema), createSession);
router.patch(
  '/:id',
  authorize('super_admin'),
  validateBody(updateLiveSessionSchema),
  updateSession,
);
router.post('/:id/cancel', authorize('super_admin'), cancelSession);
router.delete('/:id', authorize('super_admin'), removeSession);
router.post('/:id/join', authorize('super_admin', 'teacher', 'student'), joinSession);

/** Course helpers used by Super Admin Live Session forms. */
router.get('/meta/courses', authorize('super_admin', 'teacher'), listCourseOptions);
router.post(
  '/meta/courses',
  authorize('super_admin'),
  validateBody(createCourseSchema),
  createCourseHandler,
);

export default router;
