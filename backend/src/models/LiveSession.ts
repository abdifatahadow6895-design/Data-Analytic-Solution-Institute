import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type MeetingPlatform = 'google_meet' | 'zoom' | 'microsoft_teams';
export type LiveSessionStatus = 'scheduled' | 'cancelled' | 'completed';

export interface ILiveSession {
  title: string;
  course: Types.ObjectId;
  teacher: Types.ObjectId;
  description: string;
  startsAt: Date;
  endsAt: Date;
  platform: MeetingPlatform;
  meetingUrl: string;
  status: LiveSessionStatus;
  createdBy: Types.ObjectId;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ILiveSessionDocument extends ILiveSession, Document {}

const liveSessionSchema = new Schema<ILiveSessionDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    teacher: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    startsAt: {
      type: Date,
      required: true,
      index: true,
    },
    endsAt: {
      type: Date,
      required: true,
      index: true,
    },
    platform: {
      type: String,
      enum: ['google_meet', 'zoom', 'microsoft_teams'],
      required: true,
    },
    meetingUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ['scheduled', 'cancelled', 'completed'],
      default: 'scheduled',
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    cancelledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

liveSessionSchema.index({ teacher: 1, startsAt: 1 });
liveSessionSchema.index({ course: 1, startsAt: 1 });

export const LiveSession: Model<ILiveSessionDocument> =
  mongoose.models.LiveSession ||
  mongoose.model<ILiveSessionDocument>('LiveSession', liveSessionSchema);
