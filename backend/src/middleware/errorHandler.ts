import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError';

/**
 * Centralized error-handling middleware.
 * Must be registered after all routes in app.ts.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors,
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: err.flatten(),
    });
    return;
  }

  const code = typeof err === 'object' && err && 'code' in err ? err.code : undefined;
  if (code === 11000) {
    res.status(409).json({ success: false, message: 'That value is already in use' });
    return;
  }
  const status =
    typeof err === 'object' && err && 'status' in err ? Number(err.status) : undefined;
  const statusCode =
    typeof err === 'object' && err && 'statusCode' in err ? Number(err.statusCode) : undefined;
  if (status === 413 || statusCode === 413) {
    res.status(413).json({
      success: false,
      message: 'Request body is too large. JSON requests are limited to 1 MB.',
    });
    return;
  }

  const name = err instanceof Error ? err.name : '';
  if (name === 'CastError' || name === 'ValidationError') {
    res.status(400).json({ success: false, message: 'The request could not be processed' });
    return;
  }

  console.error('Unhandled error:', err instanceof Error ? err.name : 'unknown');

  res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
}
