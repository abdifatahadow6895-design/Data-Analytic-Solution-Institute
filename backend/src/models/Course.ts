import mongoose, { Schema, type Document, type Model } from 'mongoose';

export type CourseStatus = 'draft' | 'published' | 'archived';
export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface ICourse {
  title: string;
  slug: string;
  description?: string;
  contentOverview: string;
  duration: string;
  level: CourseLevel;
  learningOutcomes: string[];
  topics: string[];
  monthlyPriceKes: number;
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
    monthlyPriceKes: {
      type: Number,
      min: 0,
      default: 0,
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
