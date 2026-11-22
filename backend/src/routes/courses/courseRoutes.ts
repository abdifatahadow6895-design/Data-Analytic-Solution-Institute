import { Router } from 'express';
import {
  getCourseBySlug,
  getMyCourseAccess,
  listCourses,
  listMyCourseLessons,
} from '../../controllers/courses/courseController';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();

router.get('/', listCourses);

/** Access/lessons must be registered before `/:slug` so "access" is not treated as a slug. */
router.get(
  '/id/:courseId/access',
  authenticate,
  authorize('student'),
  getMyCourseAccess,
);

router.get(
  '/id/:courseId/lessons',
  authenticate,
  authorize('student'),
  listMyCourseLessons,
);

router.get('/:slug', getCourseBySlug);

export default router;
