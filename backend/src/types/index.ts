import type { Request } from 'express';

/**
 * Platform roles — SUPER_ADMIN is the highest authority and is distinct from ADMIN.
 * Canonical stored values: super_admin | admin | teacher | student
 */
export type UserRole = 'super_admin' | 'admin' | 'teacher' | 'student';

export type UserStatus = 'active' | 'suspended';

export const USER_ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  TEACHER: 'teacher',
  STUDENT: 'student',
} as const satisfies Record<string, UserRole>;

export const PUBLIC_REGISTRATION_ROLES: readonly UserRole[] = ['student'] as const;

export interface JwtAccessPayload {
  sub: string;
  role: UserRole;
  type: 'access';
}

export interface JwtRefreshPayload {
  sub: string;
  type: 'refresh';
  jti: string;
}

/** Authenticated user context attached by authenticate middleware (never includes passwordHash). */
export interface AuthUserContext {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  isEmailVerified: boolean;
}

/** Express request extended with authenticated user context. */
export interface AuthRequest extends Request {
  user?: AuthUserContext;
}

export interface ApiSuccessResponse<T = unknown> {
  success: true;
  message: string;
  data?: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: unknown;
}

/** @deprecated Prefer JwtAccessPayload — kept briefly for migration clarity */
export type JwtPayload = JwtAccessPayload;
