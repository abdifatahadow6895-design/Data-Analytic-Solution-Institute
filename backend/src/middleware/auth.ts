import type { NextFunction, Response } from 'express';
import { User } from '../models/User';
import type { AuthRequest, UserRole } from '../types';
import { ApiError } from '../utils/ApiError';
import { verifyAccessToken } from '../utils/tokens';

function extractBearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
  return token;
}

/**
 * Verifies JWT access token, loads the user from the database, and attaches
 * a sanitized user context to the request. Never trusts a client-supplied role.
 */
export async function authenticate(
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      next(new ApiError(401, 'Authentication required'));
      return;
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      next(new ApiError(401, 'Invalid or expired access token'));
      return;
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      next(new ApiError(401, 'Authentication required'));
      return;
    }

    if (user.status === 'suspended') {
      next(new ApiError(403, 'Account is suspended'));
      return;
    }
    if (user.status === 'pending' || user.status === 'rejected') {
      next(new ApiError(403, 'This account is not approved for access'));
      return;
    }

    // Database-backed identity — ignore any role claim mismatches by reloading from DB
    req.user = {
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      role: user.role,
      status: user.status,
      isEmailVerified: user.isEmailVerified,
    };

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Role-based authorization. Deny by default unless the authenticated user's
 * database role is explicitly listed.
 */
export function authorize(...allowedRoles: UserRole[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ApiError(401, 'Authentication required'));
      return;
    }

    if (allowedRoles.length === 0 || !allowedRoles.includes(req.user.role)) {
      next(new ApiError(403, 'Forbidden'));
      return;
    }

    next();
  };
}
