import type { Response } from 'express';
import {
  getAdminInstitutionSettings,
  getPublicSiteStatus,
  updateInstitutionSettings,
} from '../../services/institution/billingPolicy';
import type { AuthRequest } from '../../types';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';

export const publicSiteStatus = asyncHandler(async (_req, res: Response) => {
  const status = await getPublicSiteStatus();
  res.status(200).json({ success: true, message: 'Site status', data: status });
});

export const getInstitutionSettingsHandler = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const settings = await getAdminInstitutionSettings();
  res.status(200).json({ success: true, message: 'Institution settings', data: settings });
});

export const updateInstitutionSettingsHandler = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  const settings = await updateInstitutionSettings(req.body, req.user.id);
  res.status(200).json({ success: true, message: 'Institution settings saved', data: settings });
});
