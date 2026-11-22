import type { Response } from 'express';
import { User } from '../../models/User';
import type { AuthRequest } from '../../types';
import { asyncHandler } from '../../utils/asyncHandler';
import { writeAuditLog } from '../../services/audit/auditService';

/**
 * Super Admin dashboard stats from available User data.
 * Does not invent payments/courses metrics that do not exist yet.
 */
export const getDashboard = asyncHandler(async (req: AuthRequest, res: Response) => {
  const [totalUsers, teachers, students, suspended, superAdmins] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'teacher' }),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ status: 'suspended' }),
    User.countDocuments({ role: 'super_admin' }),
  ]);

  await writeAuditLog({
    actorId: req.user?.id,
    action: 'super_admin.dashboard.view',
    resource: 'super-admin/dashboard',
    success: true,
    ip: req.ip,
    userAgent: req.get('user-agent') ?? undefined,
  });

  res.status(200).json({
    success: true,
    message: 'Super Admin dashboard',
    data: {
      stats: {
        totalUsers,
        teachers,
        students,
        suspendedAccounts: suspended,
        superAdmins,
      },
      generatedAt: new Date().toISOString(),
    },
  });
});
