import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { listNotifications } from '../../services/notifications/notificationService';
import type { AuthRequest } from '../../types';

const router = Router();

router.get(
  '/',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const notifications = await listNotifications(req.user!.id);
    res.status(200).json({ success: true, data: { notifications } });
  }),
);

export default router;
