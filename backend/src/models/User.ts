import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { UserRole, UserStatus } from '../types';

export interface IUser {
  fullName: string;
  email: string;
  /** Normalized Kenyan mobile e.g. 2547XXXXXXXX — optional unique */
  phoneNumber?: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  isEmailVerified: boolean;
  lastLoginAt?: Date;
  qualifications?: string;
  teachingExperience?: string;
  specialization?: string;
  applicationNote?: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserDocument extends IUser, Document {
  toSafeObject(): {
    id: string;
    fullName: string;
    email: string;
    phoneNumber?: string;
    role: UserRole;
    status: UserStatus;
    isEmailVerified: boolean;
    lastLoginAt?: Date;
    createdAt: Date;
    updatedAt: Date;
  };
}

const userSchema = new Schema<IUserDocument>(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name must be at most 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [254, 'Email is too long'],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email format'],
    },
    phoneNumber: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
      maxlength: [15, 'Phone number is too long'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ['super_admin', 'teacher', 'student'],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'pending', 'rejected'],
      default: 'active',
      index: true,
    },
    qualifications: { type: String, trim: true, maxlength: 2000 },
    teachingExperience: { type: String, trim: true, maxlength: 2000 },
    specialization: { type: String, trim: true, maxlength: 500 },
    applicationNote: { type: String, trim: true, maxlength: 2000 },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

userSchema.index({ role: 1, status: 1 });

userSchema.methods.toSafeObject = function toSafeObject(this: IUserDocument) {
  return {
    id: this._id.toString(),
    fullName: this.fullName,
    email: this.email,
    phoneNumber: this.phoneNumber,
    role: this.role,
    status: this.status,
    isEmailVerified: this.isEmailVerified,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User: Model<IUserDocument> =
  mongoose.models.User || mongoose.model<IUserDocument>('User', userSchema);
