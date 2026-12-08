import type { Response } from 'express';
import { User } from '../../models/User';
import { Course } from '../../models/Course';
import { Payment } from '../../models/Payment';
import { AuditLog } from '../../models/AuditLog';
import type { AuthRequest } from '../../types';
import { asyncHandler } from '../../utils/asyncHandler';
import { writeAuditLog } from '../../services/audit/auditService';

function serializeAudit(row: {
  _id: { toString(): string };
  action: string;
  resource?: string;
  success: boolean;
  createdAt: Date;
}) {
  return {
    id: row._id.toString(),
    action: row.action,
    resource: row.resource ?? '',
    success: row.success,
    at: row.createdAt.toISOString(),
  };
}

export const getDashboard = asyncHandler(async (req: AuthRequest, res: Response) => {
  const [
    totalUsers,
    teachers,
    pendingTeachers,
    students,
    activeStudents,
    suspended,
    superAdmins,
    publishedCourses,
    pendingPayments,
    recentAudit,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'teacher', status: 'active' }),
    User.countDocuments({ role: 'teacher', status: 'pending' }),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'student', status: 'active' }),
    User.countDocuments({ status: 'suspended' }),
    User.countDocuments({ role: 'super_admin' }),
    Course.countDocuments({ status: 'published' }),
    Payment.countDocuments({ status: 'pending' }),
    AuditLog.find({}).sort({ createdAt: -1 }).limit(20).lean(),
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
        pendingTeachers,
        students,
        activeStudents,
        approvedTeachers: teachers,
        totalCourses: publishedCourses,
        suspendedAccounts: suspended,
        superAdmins,
        publishedCourses,
        pendingPayments,
      },
      audit: recentAudit.map(serializeAudit),
      generatedAt: new Date().toISOString(),
    },
  });
});

export const listAuditLogs = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const rows = await AuditLog.find({}).sort({ createdAt: -1 }).limit(100).lean();
  res.status(200).json({
    success: true,
    message: 'Audit log',
    data: { events: rows.map(serializeAudit) },
  });
});
