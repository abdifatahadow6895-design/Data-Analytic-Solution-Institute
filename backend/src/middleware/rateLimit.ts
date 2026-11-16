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
}

/**
 * Lightweight in-memory rate limiter for auth endpoints.
 * Sufficient for single-instance deployments; swap for Redis in multi-node production.
 */
export function rateLimit({ windowMs, max, keyPrefix }: RateLimitOptions) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (env.isTest) {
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
