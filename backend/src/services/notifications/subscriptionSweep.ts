import { Subscription } from '../../models/Subscription';
import { Course } from '../../models/Course';
import { notifyUser } from './notificationService';

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * Time-based in-app notices for monthly subscriptions only.
 * One-time historical access is never given an expiry notice.
 * Safe to run repeatedly: dedupe keys prevent duplicate rows.
 */
export async function runSubscriptionNotificationSweep(now: Date = new Date()) {
  const soon = new Date(now.getTime() + THREE_DAYS_MS);
  let expiringNotices = 0;
  let expiredNotices = 0;

  const expiring = await Subscription.find({
    billingType: 'monthly',
    status: 'active',
    expiresAt: { $gt: now, $lte: soon },
  });

  for (const sub of expiring) {
    const course = await Course.findById(sub.course).select('title').lean();
    const key = `expiring:${sub._id.toString()}:${sub.expiresAt.toISOString()}`;
    const before = await notifyUser(
      sub.student.toString(),
      'subscription_expiring',
      'Subscription ending soon',
      `${course?.title ?? 'A course'} expires on ${sub.expiresAt.toISOString()}. Renew before that date to keep access.`,
      key,
    );
    if (before.createdAt.getTime() >= now.getTime() - 5000) expiringNotices += 1;
  }

  const due = await Subscription.find({
    billingType: 'monthly',
    status: 'active',
    expiresAt: { $lte: now },
  });

  for (const sub of due) {
    sub.status = 'expired';
    await sub.save();
    const course = await Course.findById(sub.course).select('title').lean();
    const title = course?.title ?? 'A course';
    await notifyUser(
      sub.student.toString(),
      'subscription_expired',
      'Subscription expired',
      `${title} is locked until a renewal payment is verified.`,
      `expired:${sub._id.toString()}:${sub.expiresAt.toISOString()}`,
    );
    await notifyUser(
      sub.student.toString(),
      'renewal_required',
      'Renewal required',
      `Submit a new M-Pesa reference for ${title}. Access stays locked until Super Admin verifies it.`,
      `renew:${sub._id.toString()}:${sub.expiresAt.toISOString()}`,
    );
    expiredNotices += 1;
  }

  return { expiringChecked: expiring.length, expiredUpdated: expiredNotices, expiringNotices };
}
