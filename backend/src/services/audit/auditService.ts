import type { Types } from 'mongoose';
import { AuditLog } from '../../models/AuditLog';

interface AuditInput {
  actorId?: string | Types.ObjectId;
  action: string;
  resource?: string;
  success: boolean;
  ip?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Records sensitive administrative / auth events.
 * Never pass passwords, tokens, or hashes in metadata.
 */
export async function writeAuditLog(input: AuditInput): Promise<void> {
  try {
    await AuditLog.create({
      actor: input.actorId,
      action: input.action,
      resource: input.resource,
      success: input.success,
      ip: input.ip,
      userAgent: input.userAgent,
      metadata: input.metadata,
    });
  } catch (error) {
    // Audit failures must not break primary flows
    console.error('Failed to write audit log');
  }
}
