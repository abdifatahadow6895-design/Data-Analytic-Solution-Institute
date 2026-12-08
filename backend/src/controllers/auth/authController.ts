import type { Response } from 'express';
import type { AuthRequest } from '../../types';
import {
  getUserById,
  loginUser,
  logoutUser,
  refreshSession,
  registerStudent,
  registerTeacher,
  requestPasswordReset,
  resetPasswordWithToken,
} from '../../services/auth/authService';
import {
  completeInitialSuperAdminSetup,
  getInitialSuperAdminAvailability,
  previewInitialSetupToken,
} from '../../services/auth/initialSuperAdminSetup';
import {
  clearRefreshTokenCookie,
  REFRESH_COOKIE_NAME,
  setRefreshTokenCookie,
} from '../../utils/cookies';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiError } from '../../utils/ApiError';

function requestMeta(req: AuthRequest) {
  return {
    ip: req.ip,
    userAgent: req.get('user-agent') ?? undefined,
  };
}

export const register = asyncHandler(async (req, res) => {
  const result = await registerStudent(req.body, requestMeta(req));
  setRefreshTokenCookie(res, result.refreshToken);

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
});

export const registerTeacherAccount = asyncHandler(async (req, res) => {
  const result = await registerTeacher(req.body, requestMeta(req));
  res.status(201).json({
    success: true,
    message: result.message,
    data: { application: result.application },
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body, requestMeta(req));
  setRefreshTokenCookie(res, result.refreshToken);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const raw = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  const result = await refreshSession(raw, requestMeta(req));
  setRefreshTokenCookie(res, result.refreshToken);

  res.status(200).json({
    success: true,
    message: 'Token refreshed',
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
});

export const logout = asyncHandler(async (req: AuthRequest, res: Response) => {
  const raw = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  await logoutUser(raw, req.user?.id, requestMeta(req));
  clearRefreshTokenCookie(res);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

export const me = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required');
  }

  const user = await getUserById(req.user.id);

  res.status(200).json({
    success: true,
    message: 'Authenticated user',
    data: { user },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await requestPasswordReset(req.body, requestMeta(req));

  res.status(200).json({
    success: true,
    message: result.message,
    data: {
      ...(result.resetToken ? { resetToken: result.resetToken } : {}),
    },
  });
});

export const initialSuperAdminAvailability = asyncHandler(async (_req, res) => {
  const status = await getInitialSuperAdminAvailability();
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    success: true,
    message: 'Initial Super Admin registration status',
    data: { open: status.open },
  });
});

export const previewInitialSuperAdmin = asyncHandler(async (req, res) => {
  const status = await previewInitialSetupToken(String(req.body.token ?? ''));
  res.status(200).json({
    success: true,
    message: 'Setup link checked',
    data: status,
  });
});

export const completeInitialSuperAdmin = asyncHandler(async (req, res) => {
  const administrator = await completeInitialSuperAdminSetup(req.body, requestMeta(req));
  res.status(201).json({
    success: true,
    message: 'Super Admin account created. You can now sign in with your email and password.',
    data: { administrator },
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await resetPasswordWithToken(req.body, requestMeta(req));

  res.status(200).json({
    success: true,
    message: result.message,
  });
});
