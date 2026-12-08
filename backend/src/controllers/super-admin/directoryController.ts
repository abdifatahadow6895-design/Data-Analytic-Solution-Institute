import type { Response } from 'express';
import type { AuthRequest } from '../../types';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  assignTeachersToCourse,
  getStudentDirectoryProfile,
  inviteSuperAdmin,
  listAdministrators,
  setManagedUserStatus,
} from '../../services/super-admin/adminDirectory';

function requireUser(req: AuthRequest) {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  return req.user;
}

export const studentProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const profile = await getStudentDirectoryProfile(String(req.params.id));
  res.status(200).json({ success: true, message: 'Student profile', data: profile });
});

export const setUserStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const actor = requireUser(req);
  const result = await setManagedUserStatus(String(req.params.id), actor.id, req.body.status);
  res.status(200).json({ success: true, message: 'Account status updated', data: result });
});

export const inviteAdministrator = asyncHandler(async (req: AuthRequest, res: Response) => {
  const actor = requireUser(req);
  const invited = await inviteSuperAdmin(actor.id, req.body);
  res.status(201).json({
    success: true,
    message: 'Super Admin invited. Share the password out of band; it is not stored in plaintext.',
    data: { administrator: invited },
  });
});

export const administrators = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const rows = await listAdministrators();
  res.status(200).json({ success: true, message: 'Administrators', data: { administrators: rows } });
});

export const assignCourseTeachers = asyncHandler(async (req: AuthRequest, res: Response) => {
  const actor = requireUser(req);
  const result = await assignTeachersToCourse(String(req.params.id), req.body.teacherIds ?? [], actor.id);
  res.status(200).json({ success: true, message: 'Teachers assigned', data: result });
});
