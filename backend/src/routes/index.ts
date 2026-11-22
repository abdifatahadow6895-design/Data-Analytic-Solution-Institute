import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import authRoutes from './auth/authRoutes';
import courseRoutes from './courses/courseRoutes';
import liveSessionRoutes from './live-sessions/liveSessionRoutes';
import paymentRoutes from './payments/paymentRoutes';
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
router.use('/courses', courseRoutes);
router.use('/payments', paymentRoutes);
router.use('/live-sessions', liveSessionRoutes);
router.use('/super-admin', superAdminRoutes);

export default router;
