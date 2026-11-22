/**
 * One-time migration: remove legacy `admin` role from the database.
 *
 * Policy (does NOT delete accounts):
 * - Find users with role `admin`
 * - Suspend them so they cannot sign in
 * - Remap role to `student` (least privilege; Super Admin can re-provision if needed)
 * - Write an audit log entry per remapped user
 *
 * Usage: npm run migrate:remove-admin-role
 */
import { connectDatabase, disconnectDatabase } from '../config/database';
import { env } from '../config/env';
import { User } from '../models/User';
import { writeAuditLog } from '../services/audit/auditService';

async function main() {
  await connectDatabase(env.mongodbUri);

  // Bypass mongoose enum cast to find legacy documents still stored as role: 'admin'
  const legacyAdmins = await User.collection
    .find({ role: 'admin' })
    .project({ _id: 1, email: 1, fullName: 1, status: 1 })
    .toArray();

  if (legacyAdmins.length === 0) {
    console.log('No legacy admin-role users found. Nothing to migrate.');
    await disconnectDatabase();
    return;
  }

  console.log(`Found ${legacyAdmins.length} legacy admin-role user(s):`);
  for (const u of legacyAdmins) {
    console.log(`  - ${u.email} (${u.fullName}) id=${String(u._id)}`);
  }

  const result = await User.collection.updateMany(
    { role: 'admin' },
    {
      $set: {
        role: 'student',
        status: 'suspended',
        updatedAt: new Date(),
      },
    },
  );

  for (const u of legacyAdmins) {
    await writeAuditLog({
      actorId: undefined,
      action: 'migration.remove_admin_role',
      resource: `user:${String(u._id)}`,
      success: true,
      metadata: {
        email: u.email,
        formerRole: 'admin',
        newRole: 'student',
        newStatus: 'suspended',
        note: 'Admin role removed from platform. Account preserved and suspended; Super Admin may re-provision.',
      },
    });
  }

  console.log(
    `Migrated ${result.modifiedCount} user(s): role → student, status → suspended. Accounts were not deleted.`,
  );
  await disconnectDatabase();
}

main().catch(async (err) => {
  console.error(err);
  try {
    await disconnectDatabase();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
