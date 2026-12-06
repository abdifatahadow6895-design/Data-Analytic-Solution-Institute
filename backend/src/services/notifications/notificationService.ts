import { Notification, type NotificationKind } from '../../models/Notification';
import { emailUser } from '../email/emailService';

export async function notifyUser(
  userId: string,
  kind: NotificationKind,
  title: string,
  body: string,
  dedupeKey?: string,
) {
  if (dedupeKey) {
    const existing = await Notification.findOne({ dedupeKey });
    if (existing) return existing;
  }
  const created = await Notification.create({ user: userId, kind, title, body, dedupeKey });
  void emailUser(userId, title, body).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Email delivery failed';
    console.error('Notification email failed', message);
  });
  return created;
}

export async function listNotifications(userId: string) {
  const rows = await Notification.find({ user: userId }).sort({ createdAt: -1 }).limit(50).lean();
  return rows.map((row) => ({
    id: row._id.toString(),
    kind: row.kind,
    title: row.title,
    body: row.body,
    readAt: row.readAt?.toISOString(),
    createdAt: row.createdAt.toISOString(),
  }));
}
