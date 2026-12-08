import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type CourseStatus = 'draft' | 'published' | 'archived';
export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type CoursePricingModel = 'one_time' | 'monthly';

export interface ICourse {
  title: string;
  slug: string;
  description?: string;
  contentOverview: string;
  duration: string;
  level: CourseLevel;
  learningOutcomes: string[];
  topics: string[];
  /** New subscriptions are monthly. one_time is retained for historical records only. */
  pricingModel: CoursePricingModel;
  /** Historical one-time fee. Not used for new checkouts. */
  oneTimePriceKes: number;
  /** Monthly subscription fee in KSh. 0 means Super Admin has not configured a price. */
  monthlyPriceKes: number;
  isOfficialCatalogue: boolean;
  teacherIds: Types.ObjectId[];
  currency: string;
  status: CourseStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICourseDocument extends ICourse, Document {}

const courseSchema = new Schema<ICourseDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 220,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: '',
    },
    contentOverview: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: '',
    },
    duration: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Monthly access',
    },
    level: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    learningOutcomes: {
      type: [String],
      default: [],
    },
    topics: {
      type: [String],
      default: [],
    },
    pricingModel: {
      type: String,
      enum: ['one_time', 'monthly'],
      default: 'monthly',
      index: true,
    },
    oneTimePriceKes: {
      type: Number,
      min: 0,
      default: 0,
    },
    monthlyPriceKes: {
      type: Number,
      min: 0,
      default: 0,
    },
    isOfficialCatalogue: {
      type: Boolean,
      default: false,
      index: true,
    },
    teacherIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    currency: {
      type: String,
      default: 'KES',
      uppercase: true,
      maxlength: 3,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'published',
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export const Course: Model<ICourseDocument> =
  mongoose.models.Course || mongoose.model<ICourseDocument>('Course', courseSchema);
