import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface IQuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  marks: number;
}

export interface IQuiz {
  course: Types.ObjectId;
  title: string;
  passingScore: number;
  questions: IQuizQuestion[];
  isPublished: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IQuizDocument extends IQuiz, Document {}

const quizSchema = new Schema<IQuizDocument>(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    passingScore: { type: Number, required: true, min: 0 },
    questions: {
      type: [
        {
          prompt: { type: String, required: true, maxlength: 1000 },
          options: { type: [String], required: true },
          correctIndex: { type: Number, required: true, min: 0 },
          marks: { type: Number, required: true, min: 1 },
        },
      ],
      required: true,
    },
    isPublished: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, versionKey: false },
);

export const Quiz: Model<IQuizDocument> =
  mongoose.models.Quiz || mongoose.model<IQuizDocument>('Quiz', quizSchema);

export interface IQuizAttempt {
  quiz: Types.ObjectId;
  student: Types.ObjectId;
  answers: number[];
  score: number;
  maxScore: number;
  passed: boolean;
  submittedAt: Date;
}

export interface IQuizAttemptDocument extends IQuizAttempt, Document {}

const attemptSchema = new Schema<IQuizAttemptDocument>(
  {
    quiz: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    answers: { type: [Number], required: true },
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    passed: { type: Boolean, required: true },
    submittedAt: { type: Date, required: true },
  },
  { timestamps: true, versionKey: false },
);

export const QuizAttempt: Model<IQuizAttemptDocument> =
  mongoose.models.QuizAttempt ||
  mongoose.model<IQuizAttemptDocument>('QuizAttempt', attemptSchema);
