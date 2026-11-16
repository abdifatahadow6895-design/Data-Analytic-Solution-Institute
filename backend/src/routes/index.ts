import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import authRoutes from './auth/authRoutes';
import liveSessionRoutes from './live-sessions/liveSessionRoutes';
import superAdminRoutes from './super-admin/superAdminRoutes';

const router = Router();

router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'Data Analytic Solution Institute API is running',
      data: {
        service: 'dasi-lms-backend',
        timestamp: new Date().toISOString(),
      },
    });
  }),
);

router.use('/auth', authRoutes);
router.use('/live-sessions', liveSessionRoutes);
router.use('/super-admin', superAdminRoutes);

export default router;
