import crypto from 'node:crypto';
import { User } from '../../models/User';
import {
  INITIAL_SETUP_PURPOSE,
  InitialSuperAdminSetup,
} from '../../models/InitialSuperAdminSetup';
import { ApiError } from '../../utils/ApiError';
import { hashPassword } from '../../utils/password';
import { hashToken } from '../../utils/tokens';
import { writeAuditLog } from '../audit/auditService';

const DEFAULT_TTL_HOURS = 48;
const RESERVE_MS = 120_000;
const SETUP_CLOSED = 'This setup link is invalid, expired, or has already been used.';

export type InitialSuperAdminSetupInput = {
  token?: string;
  fullName: string;
  email: string;
  password: string;
};

function mongoErrorCode(error: unknown): number | undefined {
  if (typeof error === 'object' && error && 'code' in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === 'number' ? code : undefined;
  }
  return undefined;
}

export function initialSetupTtlHours(): number {
  const raw = process.env.INITIAL_SUPER_ADMIN_SETUP_TTL_HOURS;
  const parsed = raw ? Number(raw) : DEFAULT_TTL_HOURS;
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 168) return DEFAULT_TTL_HOURS;
  return parsed;
}

export async function superAdminExists(): Promise<boolean> {
  const count = await User.countDocuments({ role: 'super_admin' });
  return count > 0;
}

function hashesMatch(incomingHex: string, storedHex: string | undefined): boolean {
  if (!storedHex || incomingHex.length !== storedHex.length) return false;
  return crypto.timingSafeEqual(Buffer.from(incomingHex), Buffer.from(storedHex));
}

/** Public probe. Returns only whether first Super Admin registration is open. */
export async function getInitialSuperAdminAvailability(): Promise<{ open: boolean }> {
  const open = !(await superAdminExists());
  return { open };
}

/** Body-only preview. Never reports whether a Super Admin account exists. */
export async function previewInitialSetupToken(rawToken: string) {
  const invalid = { validToken: false as const };
  if (await superAdminExists()) return invalid;

  const incoming = hashToken(rawToken.trim());
  const doc = await InitialSuperAdminSetup.findOne({
    purpose: INITIAL_SETUP_PURPOSE,
    usedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  }).select('+tokenHash');

  if (!doc || !hashesMatch(incoming, doc.tokenHash)) return invalid;
  return { validToken: true as const };
}

export async function issueInitialSuperAdminSetupToken(): Promise<{
  rawToken: string;
  expiresAt: Date;
}> {
  if (await superAdminExists()) {
    throw new ApiError(409, 'A Super Admin account already exists. Initial setup is closed.');
  }

  const rawToken = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + initialSetupTtlHours() * 60 * 60 * 1000);
  await InitialSuperAdminSetup.findOneAndUpdate(
    { purpose: INITIAL_SETUP_PURPOSE },
    {
      $set: {
        purpose: INITIAL_SETUP_PURPOSE,
        tokenHash: hashToken(rawToken),
        expiresAt,
      },
      $unset: { usedAt: 1, createdUser: 1, reservedAt: 1, reserveId: 1 },
    },
    { upsert: true, new: true },
  );

  await writeAuditLog({
    action: 'super_admin.initial_setup.token_issued',
    resource: 'initial-super-admin-setup',
    success: true,
    metadata: { expiresAt: expiresAt.toISOString() },
  });

  return { rawToken, expiresAt };
}

async function releaseReservation(reserveId: string) {
  await InitialSuperAdminSetup.updateOne(
    { purpose: INITIAL_SETUP_PURPOSE, reserveId, usedAt: { $exists: false } },
    { $unset: { reservedAt: 1, reserveId: 1 } },
  );
}

async function reserveTokenSetupSlot(tokenHash: string): Promise<string> {
  const reserveId = crypto.randomBytes(16).toString('hex');
  const stale = new Date(Date.now() - RESERVE_MS);
  const reserved = await InitialSuperAdminSetup.findOneAndUpdate(
    {
      purpose: INITIAL_SETUP_PURPOSE,
      tokenHash,
      usedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
      $or: [{ reservedAt: { $exists: false } }, { reservedAt: { $lte: stale } }],
    },
    { $set: { reservedAt: new Date(), reserveId } },
    { new: true },
  );
  if (!reserved) {
    throw new ApiError(400, SETUP_CLOSED);
  }
  return reserveId;
}

/** First-wins public claim: unique `purpose` document is the mutex (no unique index on role). */
async function reservePublicSetupSlot(): Promise<string> {
  const reserveId = crypto.randomBytes(16).toString('hex');
  const stale = new Date(Date.now() - RESERVE_MS);
  try {
    const reserved = await InitialSuperAdminSetup.findOneAndUpdate(
      {
        purpose: INITIAL_SETUP_PURPOSE,
        usedAt: { $exists: false },
        $or: [{ reservedAt: { $exists: false } }, { reservedAt: { $lte: stale } }],
      },
      {
        $set: { reservedAt: new Date(), reserveId },
        $setOnInsert: {
          purpose: INITIAL_SETUP_PURPOSE,
          tokenHash: hashToken(crypto.randomBytes(32).toString('base64url')),
          expiresAt: new Date(Date.now() + initialSetupTtlHours() * 60 * 60 * 1000),
        },
      },
      { upsert: true, new: true },
    );
    if (!reserved) {
      throw new ApiError(400, SETUP_CLOSED);
    }
    return reserveId;
  } catch (error) {
    if (mongoErrorCode(error) === 11000) {
      throw new ApiError(400, SETUP_CLOSED);
    }
    throw error;
  }
}

async function createFirstSuperAdmin(
  reserveId: string,
  input: { fullName: string; email: string; password: string },
  meta?: { ip?: string; userAgent?: string },
) {
  if (await superAdminExists()) {
    await releaseReservation(reserveId);
    throw new ApiError(410, SETUP_CLOSED);
  }

  try {
    const user = await User.create({
      fullName: input.fullName.trim(),
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: 'super_admin',
      status: 'active',
      isEmailVerified: true,
    });

    const consumed = await InitialSuperAdminSetup.findOneAndUpdate(
      {
        purpose: INITIAL_SETUP_PURPOSE,
        reserveId,
        usedAt: { $exists: false },
      },
      { $set: { usedAt: new Date(), createdUser: user._id }, $unset: { reservedAt: 1, reserveId: 1 } },
      { new: true },
    );

    if (!consumed) {
      await User.deleteOne({ _id: user._id, role: 'super_admin' });
      throw new ApiError(400, SETUP_CLOSED);
    }

    await writeAuditLog({
      actorId: user._id.toString(),
      action: 'super_admin.initial_setup.completed',
      resource: `user:${user._id.toString()}`,
      success: true,
      ip: meta?.ip,
      userAgent: meta?.userAgent,
      metadata: { email: input.email },
    });

    return {
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    };
  } catch (error) {
    await releaseReservation(reserveId);
    if (error instanceof ApiError) throw error;
    if (mongoErrorCode(error) === 11000) {
      throw new ApiError(409, 'An account with this email already exists');
    }
    throw error;
  }
}

export async function completeInitialSuperAdminSetup(
  input: InitialSuperAdminSetupInput,
  meta?: { ip?: string; userAgent?: string },
) {
  if (await superAdminExists()) {
    throw new ApiError(410, SETUP_CLOSED);
  }

  const email = input.email.toLowerCase().trim();
  const emailTaken = await User.findOne({ email }).select('_id');
  if (emailTaken) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const rawToken = input.token?.trim();
  const reserveId = rawToken
    ? await reserveTokenSetupSlot(hashToken(rawToken))
    : await reservePublicSetupSlot();

  return createFirstSuperAdmin(reserveId, { fullName: input.fullName, email, password: input.password }, meta);
}
