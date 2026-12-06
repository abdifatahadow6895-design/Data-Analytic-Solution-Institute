import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface ICourseMaterial {
  course: Types.ObjectId;
  lesson?: Types.ObjectId;
  title: string;
  description: string;
  topic: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  isPublished: boolean;
  uploadedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICourseMaterialDocument extends ICourseMaterial, Document {}

const courseMaterialSchema = new Schema<ICourseMaterialDocument>(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lesson: { type: Schema.Types.ObjectId, ref: 'Lesson' },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    topic: { type: String, trim: true, maxlength: 120, default: 'General' },
    originalName: { type: String, required: true, maxlength: 260 },
    storedName: { type: String, required: true },
    mimeType: { type: String, required: true, default: 'application/pdf' },
    sizeBytes: { type: Number, required: true, min: 1 },
    isPublished: { type: Boolean, default: false, index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, versionKey: false },
);

export const CourseMaterial: Model<ICourseMaterialDocument> =
  mongoose.models.CourseMaterial ||
  mongoose.model<ICourseMaterialDocument>('CourseMaterial', courseMaterialSchema);
