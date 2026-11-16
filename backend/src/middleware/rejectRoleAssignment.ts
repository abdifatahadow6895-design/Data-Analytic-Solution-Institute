import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/ApiError';
import { writeAuditLog } from '../services/audit/auditService';

/**
 * Blocks any public attempt to self-assign a role (privilege escalation).
 */
export async function rejectRoleAssignment(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  if (req.body && Object.prototype.hasOwnProperty.call(req.body, 'role')) {
    await writeAuditLog({
      action: 'auth.register.privilege_escalation_blocked',
      success: false,
      ip: req.ip,
      userAgent: req.get('user-agent') ?? undefined,
      metadata: { attemptedRole: String(req.body.role) },
    });
    next(new ApiError(403, 'Cannot assign role during public registration'));
    return;
  }
  next();
}
