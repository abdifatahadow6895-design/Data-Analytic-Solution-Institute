import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface ILesson {
  course: Types.ObjectId;
  title: string;
  description: string;
  order: number;
  videoUrl?: string;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ILessonDocument extends ILesson, Document {}

const lessonSchema = new Schema<ILessonDocument>(
  {
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    order: {
      type: Number,
      default: 1,
      min: 1,
    },
    videoUrl: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

lessonSchema.index({ course: 1, order: 1 });

export const Lesson: Model<ILessonDocument> =
  mongoose.models.Lesson || mongoose.model<ILessonDocument>('Lesson', lessonSchema);
