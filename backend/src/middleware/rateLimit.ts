import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

interface RateLimitOptions {
  windowMs: number;
  max: number;
  keyPrefix: string;
  /** Tests skip unless this is false (used to prove the limiter itself). */
  skipWhenTest?: boolean;
}

/**
 * Lightweight in-memory rate limiter for auth and public payment endpoints.
 * Sufficient for single-instance deployments; swap for Redis in multi-node production.
 */
export function rateLimit({ windowMs, max, keyPrefix, skipWhenTest = true }: RateLimitOptions) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (skipWhenTest && env.isTest) {
      next();
      return;
    }

    const now = Date.now();
    const key = `${keyPrefix}:${req.ip ?? 'unknown'}`;
    const current = buckets.get(key);

    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    current.count += 1;
    if (current.count > max) {
      next(new ApiError(429, 'Too many attempts. Please try again later.'));
      return;
    }

    next();
  };
}

/** Auth login: 20 attempts / 15 minutes per IP */
export const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyPrefix: 'auth-login',
});

/** Registration: 10 attempts / 15 minutes per IP */
export const registerRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: 'auth-register',
});

/** Forgot password: 5 attempts / 15 minutes per IP */
export const forgotPasswordRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyPrefix: 'auth-forgot',
});

/** Public register-and-pay: 10 attempts / 15 minutes per IP */
export const registerAndPayRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: 'payments-register',
});

/** Public transaction-reference submit: 20 attempts / 15 minutes per IP */
export const submitReferenceRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyPrefix: 'payments-reference',
});

/** Initial Super Admin setup: 8 attempts / 15 minutes per IP */
export const initialSuperAdminSetupRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  keyPrefix: 'auth-initial-super-admin',
});
