import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type PaymentStatus = 'pending' | 'success' | 'failed' | 'rejected';
export type PaymentProvider = 'mpesa';
export type PaymentMode = 'live' | 'test' | 'manual';
export type PaymentVerificationMethod = 'manual' | 'daraja' | 'none';
export type PaymentPricingModel = 'one_time' | 'monthly';

export interface IPayment {
  student: Types.ObjectId;
  course: Types.ObjectId;
  /** All courses included in this checkout (one-time multi-select). */
  selectedCourseIds: Types.ObjectId[];
  pricingModel: PaymentPricingModel;
  subscription?: Types.ObjectId;
  amount: number;
  currency: string;
  provider: PaymentProvider;
  mode: PaymentMode;
  verificationMethod: PaymentVerificationMethod;
  phoneNumber: string;
  status: PaymentStatus;
  /** Student-submitted M-Pesa Send Money transaction/reference code */
  transactionReference?: string;
  checkoutRequestId?: string;
  merchantRequestId?: string;
  mpesaReceiptNumber?: string;
  failureReason?: string;
  verifiedBy?: Types.ObjectId;
  verifiedAt?: Date;
  rejectionReason?: string;
  verificationNote?: string;
  /** Raw provider payload — never returned to clients by default */
  providerPayload?: Record<string, unknown>;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IPaymentDocument extends IPayment, Document {}

const paymentSchema = new Schema<IPaymentDocument>(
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
    selectedCourseIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Course' }],
      default: [],
      index: true,
    },
    pricingModel: {
      type: String,
      enum: ['one_time', 'monthly'],
      default: 'one_time',
      index: true,
    },
    subscription: {
      type: Schema.Types.ObjectId,
      ref: 'Subscription',
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      default: 'KES',
      uppercase: true,
    },
    provider: {
      type: String,
      enum: ['mpesa'],
      default: 'mpesa',
    },
    mode: {
      type: String,
      enum: ['live', 'test', 'manual'],
      required: true,
      index: true,
    },
    verificationMethod: {
      type: String,
      enum: ['manual', 'daraja', 'none'],
      default: 'manual',
      index: true,
    },
    phoneNumber: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'success', 'failed', 'rejected'],
      default: 'pending',
      index: true,
    },
    transactionReference: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 64,
    },
    checkoutRequestId: {
      type: String,
      index: true,
      sparse: true,
    },
    merchantRequestId: {
      type: String,
      index: true,
      sparse: true,
    },
    mpesaReceiptNumber: {
      type: String,
      index: true,
      sparse: true,
    },
    failureReason: {
      type: String,
      maxlength: 500,
    },
    verifiedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: {
      type: Date,
    },
    rejectionReason: {
      type: String,
      maxlength: 500,
    },
    verificationNote: {
      type: String,
      maxlength: 500,
    },
    providerPayload: {
      type: Schema.Types.Mixed,
      select: false,
    },
    paidAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export const TRANSACTION_REFERENCE_INDEX_NAME = 'transactionReference_1';

/** Unique among non-empty strings only. Missing, null, and "" are excluded. */
export const TRANSACTION_REFERENCE_INDEX_OPTIONS = {
  unique: true,
  name: TRANSACTION_REFERENCE_INDEX_NAME,
  partialFilterExpression: {
    transactionReference: { $type: 'string', $gt: '' },
  },
} as const;

paymentSchema.index({ transactionReference: 1 }, TRANSACTION_REFERENCE_INDEX_OPTIONS);
paymentSchema.index({ student: 1, createdAt: -1 });
paymentSchema.index({ course: 1, status: 1 });
paymentSchema.index({ status: 1, verificationMethod: 1 });

export const Payment: Model<IPaymentDocument> =
  mongoose.models.Payment || mongoose.model<IPaymentDocument>('Payment', paymentSchema);
