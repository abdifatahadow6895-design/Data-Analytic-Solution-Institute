import type { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';

/** 404 handler for unmatched routes. */
export function notFound(_req: Request, _res: Response, next: NextFunction): void {
  next(new ApiError(404, 'Route not found'));
}
