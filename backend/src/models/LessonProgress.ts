import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface ILessonProgress {
  student: Types.ObjectId;
  course: Types.ObjectId;
  lesson: Types.ObjectId;
  completedAt: Date;
}

export interface ILessonProgressDocument extends ILessonProgress, Document {}

const lessonProgressSchema = new Schema<ILessonProgressDocument>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lesson: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true },
    completedAt: { type: Date, required: true },
  },
  { timestamps: true, versionKey: false },
);

lessonProgressSchema.index({ student: 1, lesson: 1 }, { unique: true });

export const LessonProgress: Model<ILessonProgressDocument> =
  mongoose.models.LessonProgress ||
  mongoose.model<ILessonProgressDocument>('LessonProgress', lessonProgressSchema);
