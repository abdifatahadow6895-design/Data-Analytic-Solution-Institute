import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export const INITIAL_SETUP_PURPOSE = 'initial_super_admin';

export interface IInitialSuperAdminSetup {
  purpose: typeof INITIAL_SETUP_PURPOSE;
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date;
  reservedAt?: Date;
  reserveId?: string;
  createdUser?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IInitialSuperAdminSetupDocument extends IInitialSuperAdminSetup, Document {}

const initialSuperAdminSetupSchema = new Schema<IInitialSuperAdminSetupDocument>(
  {
    purpose: {
      type: String,
      required: true,
      unique: true,
      default: INITIAL_SETUP_PURPOSE,
    },
    tokenHash: {
      type: String,
      required: true,
      select: false,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    usedAt: {
      type: Date,
    },
    reservedAt: {
      type: Date,
    },
    reserveId: {
      type: String,
    },
    createdUser: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true, versionKey: false },
);

export const InitialSuperAdminSetup: Model<IInitialSuperAdminSetupDocument> =
  mongoose.models.InitialSuperAdminSetup ||
  mongoose.model<IInitialSuperAdminSetupDocument>(
    'InitialSuperAdminSetup',
    initialSuperAdminSetupSchema,
  );
