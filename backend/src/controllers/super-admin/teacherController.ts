import type { Response } from 'express';
import { listTeacherApplications, reviewTeacherApplication } from '../../services/auth/authService';
import type { AuthRequest } from '../../types';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';

export const listTeachers = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const applications = await listTeacherApplications();
  res.status(200).json({ success: true, message: 'Teacher applications', data: { applications } });
});

export const approveTeacher = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  const application = await reviewTeacherApplication(String(req.params.id), req.user.id, {
    status: 'active',
  });
  res.status(200).json({ success: true, message: 'Teacher approved', data: { application } });
});

export const rejectTeacher = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  const reason = typeof req.body?.reason === 'string' ? req.body.reason : undefined;
  if (!reason) throw new ApiError(400, 'A rejection reason is required');
  const application = await reviewTeacherApplication(String(req.params.id), req.user.id, {
    status: 'rejected',
    reason,
  });
  res.status(200).json({ success: true, message: 'Teacher application rejected', data: { application } });
});
