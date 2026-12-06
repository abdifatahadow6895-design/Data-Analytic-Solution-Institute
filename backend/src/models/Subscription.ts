import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

/**
 * Course subscription payment state.
 * Only `active` with a non-expired window grants live-session join access.
 */
export type SubscriptionStatus = 'active' | 'pending' | 'unpaid' | 'expired';
export type SubscriptionBillingType = 'one_time' | 'monthly';

export interface ISubscription {
  student: Types.ObjectId;
  course: Types.ObjectId;
  /** Most recent successful payment that activated/renewed this subscription */
  payment?: Types.ObjectId;
  billingType: SubscriptionBillingType;
  status: SubscriptionStatus;
  startsAt: Date;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISubscriptionDocument extends ISubscription, Document {}

const subscriptionSchema = new Schema<ISubscriptionDocument>(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    payment: {
      type: Schema.Types.ObjectId,
      ref: 'Payment',
      index: true,
    },
    billingType: {
      type: String,
      enum: ['one_time', 'monthly'],
      default: 'one_time',
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'pending', 'unpaid', 'expired'],
      required: true,
      index: true,
    },
    startsAt: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

subscriptionSchema.index({ student: 1, course: 1, status: 1 });

export const Subscription: Model<ISubscriptionDocument> =
  mongoose.models.Subscription ||
  mongoose.model<ISubscriptionDocument>('Subscription', subscriptionSchema);
