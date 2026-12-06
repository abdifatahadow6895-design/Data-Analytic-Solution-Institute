/**
 * Read-only report of active one-time course access.
 * Does not update or delete records. Refuses Mubarak database names.
 */
import dotenv from 'dotenv';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { Subscription } from '../models/Subscription';

dotenv.config();

async function main() {
  const uri = process.env.MONGODB_URI ?? '';
  if (/mubarak/i.test(uri)) {
    throw new Error('Refusing to run against a Mubarak database');
  }
  await connectDatabase();
  const rows = await Subscription.find({ billingType: 'one_time', status: 'active' })
    .populate('student', 'fullName email')
    .populate('course', 'title slug')
    .lean();

  const report = rows.map((row) => {
    const student = row.student as { fullName?: string; email?: string } | null;
    const course = row.course as { title?: string; slug?: string } | null;
    return {
      subscriptionId: row._id.toString(),
      student: student?.email ?? 'unknown',
      studentName: student?.fullName ?? '',
      course: course?.title ?? 'unknown',
      slug: course?.slug ?? '',
      startsAt: row.startsAt,
      expiresAt: row.expiresAt,
      review: 'Super Admin must decide whether historical access continues. Do not invent a monthly expiry.',
    };
  });

  console.log(
    JSON.stringify(
      {
        mode: 'read-only',
        activeOneTimeAccessCount: report.length,
        records: report,
      },
      null,
      2,
    ),
  );
  await disconnectDatabase();
}

void main().catch(async (err) => {
  console.error(err);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});