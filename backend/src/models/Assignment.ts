import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface IAssignment {
  course: Types.ObjectId;
  title: string;
  description: string;
  deadline: Date;
  materialIds: Types.ObjectId[];
  maxMarks: number;
  isPublished: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAssignmentDocument extends IAssignment, Document {}

const assignmentSchema = new Schema<IAssignmentDocument>(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 4000, default: '' },
    deadline: { type: Date, required: true },
    materialIds: { type: [{ type: Schema.Types.ObjectId, ref: 'CourseMaterial' }], default: [] },
    maxMarks: { type: Number, required: true, min: 1, default: 100 },
    isPublished: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, versionKey: false },
);

export const Assignment: Model<IAssignmentDocument> =
  mongoose.models.Assignment || mongoose.model<IAssignmentDocument>('Assignment', assignmentSchema);

export interface IAssignmentSubmission {
  assignment: Types.ObjectId;
  student: Types.ObjectId;
  text: string;
  submittedAt: Date;
  marks?: number;
  feedback?: string;
}

export interface IAssignmentSubmissionDocument extends IAssignmentSubmission, Document {}

const submissionSchema = new Schema<IAssignmentSubmissionDocument>(
  {
    assignment: { type: Schema.Types.ObjectId, ref: 'Assignment', required: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    text: { type: String, required: true, maxlength: 8000 },
    submittedAt: { type: Date, required: true },
    marks: { type: Number, min: 0 },
    feedback: { type: String, maxlength: 2000 },
  },
  { timestamps: true, versionKey: false },
);

submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

export const AssignmentSubmission: Model<IAssignmentSubmissionDocument> =
  mongoose.models.AssignmentSubmission ||
  mongoose.model<IAssignmentSubmissionDocument>('AssignmentSubmission', submissionSchema);
