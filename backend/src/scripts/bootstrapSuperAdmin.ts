/**
 * One-time Super Admin provisioning.
 *
 * Usage:
 *   BOOTSTRAP_SUPER_ADMIN_EMAIL=... \
 *   BOOTSTRAP_SUPER_ADMIN_PASSWORD=... \
 *   BOOTSTRAP_SUPER_ADMIN_FULL_NAME=... \
 *   npm run bootstrap:super-admin
 *
 * Rules:
 * - Refuses if a Super Admin already exists.
 * - Never creates credentials from hardcoded values.
 * - Does not expose the password in logs.
 */
import { connectDatabase } from '../config/database';
import { env } from '../config/env';
import { User } from '../models/User';
import { hashPassword } from '../utils/password';
import { writeAuditLog } from '../services/audit/auditService';
import mongoose from 'mongoose';

async function main(): Promise<void> {
  const { email, password, fullName } = env.bootstrapSuperAdmin;

  if (!email || !password || !fullName) {
    console.error(
      'Missing bootstrap credentials. Set BOOTSTRAP_SUPER_ADMIN_EMAIL, BOOTSTRAP_SUPER_ADMIN_PASSWORD, and BOOTSTRAP_SUPER_ADMIN_FULL_NAME.',
    );
    process.exit(1);
  }

  await connectDatabase();

  const existingSuperAdmin = await User.findOne({ role: 'super_admin' });
  if (existingSuperAdmin) {
    console.error('A Super Admin already exists. Bootstrap aborted.');
    await writeAuditLog({
      action: 'bootstrap.super_admin.aborted',
      success: false,
      metadata: { reason: 'already_exists' },
    });
    process.exit(1);
  }

  const emailTaken = await User.findOne({ email: email.toLowerCase() });
  if (emailTaken) {
    console.error('Bootstrap email is already registered to another account.');
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  const user = await User.create({
    fullName,
    email: email.toLowerCase(),
    passwordHash,
    role: 'super_admin',
    status: 'active',
    isEmailVerified: true,
  });

  await writeAuditLog({
    actorId: user._id,
    action: 'bootstrap.super_admin.created',
    success: true,
    metadata: { email: user.email },
  });

  console.log(`Super Admin created successfully: ${user.email}`);
  console.log('Remove BOOTSTRAP_SUPER_ADMIN_* values from your environment now.');
}

main()
  .catch((error) => {
    console.error('Bootstrap failed');
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
