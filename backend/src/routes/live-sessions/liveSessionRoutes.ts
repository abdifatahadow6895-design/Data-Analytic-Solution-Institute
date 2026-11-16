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

router.get('/', authorize('admin', 'super_admin', 'teacher', 'student'), listSessions);
router.get(
  '/form-options',
  authorize('admin', 'super_admin'),
  formOptions,
);
router.post(
  '/',
  authorize('admin', 'super_admin'),
  validateBody(createLiveSessionSchema),
  createSession,
);
router.patch(
  '/:id',
  authorize('admin', 'super_admin'),
  validateBody(updateLiveSessionSchema),
  updateSession,
);
router.post('/:id/cancel', authorize('admin', 'super_admin'), cancelSession);
router.delete('/:id', authorize('admin', 'super_admin'), removeSession);
router.post(
  '/:id/join',
  authorize('admin', 'super_admin', 'teacher', 'student'),
  joinSession,
);

/** Minimal course helpers used by Live Session admin forms. */
router.get('/meta/courses', authorize('admin', 'super_admin', 'teacher'), listCourseOptions);
router.post(
  '/meta/courses',
  authorize('admin', 'super_admin'),
  validateBody(createCourseSchema),
  createCourseHandler,
);

export default router;
