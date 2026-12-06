import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface ICertificate {
  student: Types.ObjectId;
  course: Types.ObjectId;
  verificationCode: string;
  issuedBy: Types.ObjectId;
  issuedAt: Date;
  requirementsMet: string[];
}

export interface ICertificateDocument extends ICertificate, Document {}

const certificateSchema = new Schema<ICertificateDocument>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    verificationCode: { type: String, required: true, unique: true, index: true },
    issuedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    issuedAt: { type: Date, required: true },
    requirementsMet: { type: [String], default: [] },
  },
  { timestamps: true, versionKey: false },
);

certificateSchema.index({ student: 1, course: 1 }, { unique: true });

export const Certificate: Model<ICertificateDocument> =
  mongoose.models.Certificate ||
  mongoose.model<ICertificateDocument>('Certificate', certificateSchema);
