import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type NotificationKind =
  | 'registration_completed'
  | 'payment_pending'
  | 'payment_verified'
  | 'payment_rejected'
  | 'subscription_activated'
  | 'subscription_expiring'
  | 'subscription_expired'
  | 'renewal_required'
  | 'live_session_published'
  | 'material_published'
  | 'renewal_confirmed'
  | 'assignment_published'
  | 'teacher_application'
  | 'teacher_approved'
  | 'teacher_rejected';

export interface INotification {
  user: Types.ObjectId;
  kind: NotificationKind;
  title: string;
  body: string;
  readAt?: Date;
  dedupeKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface INotificationDocument extends INotification, Document {}

const notificationSchema = new Schema<INotificationDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, required: true, index: true },
    title: { type: String, required: true, maxlength: 160 },
    body: { type: String, required: true, maxlength: 1000 },
    readAt: { type: Date },
    dedupeKey: { type: String, sparse: true, unique: true },
  },
  { timestamps: true, versionKey: false },
);

export const Notification: Model<INotificationDocument> =
  mongoose.models.Notification ||
  mongoose.model<INotificationDocument>('Notification', notificationSchema);
