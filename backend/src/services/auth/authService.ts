import crypto from 'node:crypto';
import { User, type IUserDocument } from '../../models/User';
import { RefreshToken } from '../../models/RefreshToken';
import { PasswordResetToken } from '../../models/PasswordResetToken';
import { ApiError } from '../../utils/ApiError';
import { hashPassword, verifyPassword } from '../../utils/password';
import {
  createRefreshJti,
  durationToMs,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/tokens';
import { env } from '../../config/env';
import { writeAuditLog } from '../audit/auditService';
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterStudentInput,
  RegisterTeacherInput,
  ResetPasswordInput,
} from '../../validators/auth/authValidators';
import type { AuthUserContext, UserRole } from '../../types';

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
const GENERIC_RESET_MESSAGE =
  'If an account exists for that email, a reset was requested. An email is sent only when the mail provider accepts it.';


const GENERIC_AUTH_ERROR = 'Invalid email or password';

function toAuthContext(user: IUserDocument): AuthUserContext {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
    status: user.status,
    isEmailVerified: user.isEmailVerified,
  };
}

function normalizePhoneForLookup(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  if (/^07\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^2547\d{8}$/.test(digits)) return digits;
  return null;
}

async function issueTokenPair(user: IUserDocument): Promise<{
  accessToken: string;
  refreshToken: string;
}> {
  const jti = createRefreshJti();
  const refreshToken = signRefreshToken(user._id.toString(), jti);
  const accessToken = signAccessToken(user._id.toString(), user.role);

  await RefreshToken.create({
    user: user._id,
    jti,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + durationToMs(env.jwtRefreshExpiresIn)),
  });

  return { accessToken, refreshToken };
}

export async function registerStudent(
  input: RegisterStudentInput,
  meta?: { ip?: string; userAgent?: string },
) {
  const { assertPublicRegistrationOpen } = await import('../institution/billingPolicy');
  await assertPublicRegistrationOpen();
  const email = input.email.toLowerCase().trim();
  const phoneNumber = normalizePhoneForLookup(input.phoneNumber);
  if (!phoneNumber) {
    throw new ApiError(400, 'Enter a valid Kenyan phone number');
  }

  const existing = await User.findOne({ $or: [{ email }, { phoneNumber }] });
  if (existing) {
    await writeAuditLog({
      action: 'auth.register.conflict',
      success: false,
      ip: meta?.ip,
      userAgent: meta?.userAgent,
      metadata: { email },
    });
    throw new ApiError(409, 'An account with these details already exists');
  }

  const passwordHash = await hashPassword(input.password);
  const user = await User.create({
    fullName: input.fullName.trim(),
    email,
    phoneNumber,
    passwordHash,
    role: 'student' satisfies UserRole,
    status: 'active',
    isEmailVerified: false,
  });

  await writeAuditLog({
    actorId: user._id,
    action: 'auth.register.student',
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    metadata: { email: user.email },
  });

  const tokens = await issueTokenPair(user);
  user.lastLoginAt = new Date();
  await user.save();

  return {
    user: user.toSafeObject(),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}

export async function registerTeacher(
  input: RegisterTeacherInput,
  meta?: { ip?: string; userAgent?: string },
) {
  const { assertPublicRegistrationOpen } = await import('../institution/billingPolicy');
  await assertPublicRegistrationOpen();
  const email = input.email.toLowerCase().trim();
  const phoneNumber = normalizePhoneForLookup(input.phoneNumber);
  if (!phoneNumber) throw new ApiError(400, 'Enter a valid Kenyan phone number');
  const existing = await User.findOne({ $or: [{ email }, { phoneNumber }] });
  if (existing) {
    throw new ApiError(409, 'An account with these details already exists');
  }
  const user = await User.create({
    fullName: input.fullName.trim(),
    email,
    phoneNumber,
    passwordHash: await hashPassword(input.password),
    role: 'teacher' satisfies UserRole,
    status: 'pending',
    isEmailVerified: false,
    qualifications: input.qualifications.trim(),
    teachingExperience: input.teachingExperience.trim(),
    specialization: input.specialization.trim(),
    applicationNote: input.applicationNote?.trim() ?? '',
  });
  const { notifyUser } = await import('../notifications/notificationService');
  await notifyUser(
    user._id.toString(),
    'teacher_application',
    'Teacher application received',
    'Your application is pending. You can sign in after Super Admin approval. This message is stored in the app. Email is sent only when mail delivery is configured.',
    `teacher-application:${user._id.toString()}`,
  );
  await writeAuditLog({
    actorId: user._id,
    action: 'auth.register.teacher',
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    metadata: { email },
  });
  return {
    application: {
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      status: user.status,
    },
    message: 'Application submitted. You cannot use the teacher portal until Super Admin approves it.',
  };
}

export async function listTeacherApplications() {
  const rows = await User.find({ role: 'teacher' })
    .sort({ createdAt: -1 })
    .select('fullName email phoneNumber status qualifications teachingExperience specialization applicationNote reviewedAt rejectionReason createdAt')
    .lean();
  return rows.map((row) => ({
    id: row._id.toString(),
    fullName: row.fullName,
    email: row.email,
    phoneNumber: row.phoneNumber,
    status: row.status,
    qualifications: row.qualifications ?? '',
    teachingExperience: row.teachingExperience ?? '',
    specialization: row.specialization ?? '',
    applicationNote: row.applicationNote ?? '',
    reviewedAt: row.reviewedAt?.toISOString(),
    rejectionReason: row.rejectionReason ?? '',
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function reviewTeacherApplication(
  teacherId: string,
  adminId: string,
  decision: { status: 'active' | 'rejected'; reason?: string },
) {
  const teacher = await User.findById(teacherId);
  if (!teacher || teacher.role !== 'teacher') {
    throw new ApiError(404, 'Teacher application not found');
  }
  if (teacher.status !== 'pending') {
    throw new ApiError(400, 'Only a pending application can be reviewed');
  }
  teacher.status = decision.status;
  teacher.set('reviewedBy', adminId);
  teacher.reviewedAt = new Date();
  if (decision.status === 'rejected') {
    teacher.rejectionReason = decision.reason?.trim() || 'Application was not approved';
    await RefreshToken.updateMany(
      { user: teacher._id, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );
  }
  await teacher.save();
  const { notifyUser } = await import('../notifications/notificationService');
  if (decision.status === 'active') {
    await notifyUser(
      teacher._id.toString(),
      'teacher_approved',
      'Teacher application approved',
      'You can now sign in to the teacher portal with the email and password you chose. Email is sent only when mail delivery is configured.',
      `teacher-approved:${teacher._id.toString()}`,
    );
  } else {
    await notifyUser(
      teacher._id.toString(),
      'teacher_rejected',
      'Teacher application not approved',
      teacher.rejectionReason || 'Your application was not approved.',
      `teacher-rejected:${teacher._id.toString()}`,
    );
  }
  await writeAuditLog({
    actorId: adminId,
    action: decision.status === 'active' ? 'teacher.approve' : 'teacher.reject',
    resource: `user:${teacher._id.toString()}`,
    success: true,
  });
  return { id: teacher._id.toString(), status: teacher.status };
}

export async function loginUser(
  input: LoginInput,
  meta?: { ip?: string; userAgent?: string },
) {
  const identifier = input.email.trim();
  const email = identifier.toLowerCase();
  const phone = normalizePhoneForLookup(identifier);

  const user = await User.findOne(
    phone ? { $or: [{ email }, { phoneNumber: phone }] } : { email },
  ).select('+passwordHash');

  if (!user) {
    await writeAuditLog({
      action: 'auth.login.failed',
      success: false,
      ip: meta?.ip,
      userAgent: meta?.userAgent,
      metadata: { email: identifier, reason: 'not_found' },
    });
    throw new ApiError(401, GENERIC_AUTH_ERROR);
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    await writeAuditLog({
      actorId: user._id,
      action: 'auth.login.failed',
      success: false,
      ip: meta?.ip,
      userAgent: meta?.userAgent,
      metadata: { email, reason: 'bad_password' },
    });
    throw new ApiError(401, GENERIC_AUTH_ERROR);
  }

  // Legacy Admin role removed — block sign-in until Super Admin remaps the account.
  if ((user.role as string) === 'admin') {
    await writeAuditLog({
      actorId: user._id,
      action: 'auth.login.legacy_admin_blocked',
      success: false,
      ip: meta?.ip,
      userAgent: meta?.userAgent,
      metadata: { email, role: 'admin' },
    });
    throw new ApiError(
      403,
      'The Admin role has been removed. Contact the Super Admin to restore access.',
    );
  }

  if (user.role === 'teacher' && user.status === 'pending') {
    throw new ApiError(403, 'Your teacher application is awaiting Super Admin approval.');
  }
  if (user.role === 'teacher' && user.status === 'rejected') {
    throw new ApiError(403, 'Your teacher application was not approved.');
  }

  if (user.status === 'suspended') {
    await writeAuditLog({
      actorId: user._id,
      action: 'auth.login.suspended',
      success: false,
      ip: meta?.ip,
      userAgent: meta?.userAgent,
      metadata: { email },
    });
    throw new ApiError(403, 'Account is suspended');
  }

  const tokens = await issueTokenPair(user);
  user.lastLoginAt = new Date();
  await user.save();

  await writeAuditLog({
    actorId: user._id,
    action: 'auth.login.success',
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    metadata: { email: user.email, role: user.role },
  });

  return {
    user: user.toSafeObject(),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}

export async function refreshSession(
  rawRefreshToken: string | undefined,
  meta?: { ip?: string; userAgent?: string },
) {
  if (!rawRefreshToken) {
    throw new ApiError(401, 'Authentication required');
  }

  let payload;
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const stored = await RefreshToken.findOne({ jti: payload.jti }).select('+tokenHash');
  if (!stored) {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }
  if (stored.revokedAt || stored.tokenHash !== hashToken(rawRefreshToken)) {
    await RefreshToken.updateMany(
      { user: stored.user, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );
    throw new ApiError(401, 'Invalid or expired refresh token');
  }
  if (stored.expiresAt.getTime() < Date.now()) {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(payload.sub);
  if (!user || user.status !== 'active') {
    await RefreshToken.updateMany(
      { user: stored.user, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );
    if (user?.role === 'teacher' && user.status === 'pending') {
      throw new ApiError(403, 'Your teacher application is awaiting Super Admin approval.');
    }
    if (user?.role === 'teacher' && user.status === 'rejected') {
      throw new ApiError(403, 'Your teacher application was not approved.');
    }
    if (user?.status === 'suspended') {
      throw new ApiError(403, 'Account is suspended');
    }
    throw new ApiError(401, 'Authentication required');
  }

  // Rotate refresh token
  stored.revokedAt = new Date();
  await stored.save();

  const tokens = await issueTokenPair(user);

  await writeAuditLog({
    actorId: user._id,
    action: 'auth.refresh.success',
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
  });

  return {
    user: user.toSafeObject(),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}

export async function logoutUser(
  rawRefreshToken: string | undefined,
  actorId?: string,
  meta?: { ip?: string; userAgent?: string },
) {
  if (rawRefreshToken) {
    try {
      const payload = verifyRefreshToken(rawRefreshToken);
      await RefreshToken.updateMany(
        { user: payload.sub, revokedAt: { $exists: false } },
        { $set: { revokedAt: new Date() } },
      );
    } catch {
      // Ignore invalid refresh token on logout
    }
  }

  await writeAuditLog({
    actorId,
    action: 'auth.logout',
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
  });
}

export async function getUserById(userId: string): Promise<AuthUserContext> {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(401, 'Authentication required');
  }
  if (user.status === 'suspended') {
    throw new ApiError(403, 'Account is suspended');
  }
  return toAuthContext(user);
}

/**
 * Always returns a generic success message to avoid email enumeration.
 * In development/test, includes resetToken so flows can be verified without email delivery.
 */
export async function requestPasswordReset(
  input: ForgotPasswordInput,
  meta?: { ip?: string; userAgent?: string },
) {
  const email = input.email.toLowerCase().trim();
  const user = await User.findOne({ email });

  if (!user || user.status === 'suspended') {
    await writeAuditLog({
      action: 'auth.forgot_password.noop',
      success: true,
      ip: meta?.ip,
      userAgent: meta?.userAgent,
      metadata: { email },
    });
    return { message: GENERIC_RESET_MESSAGE };
  }

  await PasswordResetToken.updateMany(
    { user: user._id, usedAt: { $exists: false } },
    { $set: { usedAt: new Date() } },
  );

  const rawToken = crypto.randomBytes(32).toString('hex');
  await PasswordResetToken.create({
    user: user._id,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
  });

  const { sendPasswordResetEmail } = await import('../email/emailService');
  const emailResult = await sendPasswordResetEmail(user.email, rawToken);
  await writeAuditLog({
    actorId: user._id,
    action: 'auth.forgot_password.issued',
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    metadata: { email, emailDelivered: emailResult.delivered, emailReason: emailResult.reason },
  });

  if (env.isDev || env.isTest) {
    return {
      message: GENERIC_RESET_MESSAGE,
      resetToken: rawToken,
    };
  }

  return { message: GENERIC_RESET_MESSAGE };
}

export async function resetPasswordWithToken(
  input: ResetPasswordInput,
  meta?: { ip?: string; userAgent?: string },
) {
  const tokenHash = hashToken(input.token.trim());
  const stored = await PasswordResetToken.findOne({ tokenHash }).select('+tokenHash');

  if (!stored || stored.usedAt || stored.expiresAt.getTime() < Date.now()) {
    await writeAuditLog({
      action: 'auth.reset_password.failed',
      success: false,
      ip: meta?.ip,
      userAgent: meta?.userAgent,
      metadata: { reason: 'invalid_or_expired' },
    });
    throw new ApiError(400, 'Invalid or expired reset token');
  }

  const user = await User.findById(stored.user).select('+passwordHash');
  if (!user || user.status === 'suspended') {
    stored.usedAt = new Date();
    await stored.save();
    throw new ApiError(400, 'Invalid or expired reset token');
  }

  user.passwordHash = await hashPassword(input.password);
  await user.save();

  stored.usedAt = new Date();
  await stored.save();

  // Revoke all refresh sessions after a password change
  await RefreshToken.updateMany(
    { user: user._id, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } },
  );

  await writeAuditLog({
    actorId: user._id,
    action: 'auth.reset_password.success',
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    metadata: { email: user.email },
  });

  return { message: 'Password updated successfully. You can sign in with your new password.' };
}
