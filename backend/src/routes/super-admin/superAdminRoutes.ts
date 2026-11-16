import { Router } from 'express';
import { getDashboard } from '../../controllers/super-admin/dashboardController';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();

// All Super Admin routes require authentication + SUPER_ADMIN role (deny by default).
router.use(authenticate);
router.use(authorize('super_admin'));

router.get('/dashboard', getDashboard);

export default router;
