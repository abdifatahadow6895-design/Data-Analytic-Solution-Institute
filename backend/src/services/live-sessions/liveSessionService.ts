import mongoose from 'mongoose';
import { Course } from '../../models/Course';
import { Enrollment } from '../../models/Enrollment';
import { LiveSession, type ILiveSessionDocument } from '../../models/LiveSession';
import { User } from '../../models/User';
import { ApiError } from '../../utils/ApiError';
import { writeAuditLog } from '../audit/auditService';
import {
  assertStudentCanAccessCourse,
  evaluateStudentLiveSessionAccess,
} from './liveSessionAccess';
import type {
  CreateLiveSessionInput,
  UpdateLiveSessionInput,
} from '../../validators/live-sessions/liveSessionValidators';
import type { AuthUserContext } from '../../types';

/** Allow join from 15 minutes before start until end. */
const EARLY_JOIN_MS = 15 * 60 * 1000;

export type SessionPhase = 'upcoming' | 'live' | 'completed' | 'cancelled';

export function computeSessionPhase(
  session: Pick<ILiveSessionDocument, 'status' | 'startsAt' | 'endsAt'>,
  now: Date = new Date(),
): SessionPhase {
  if (session.status === 'cancelled') return 'cancelled';
  if (session.status === 'completed') return 'completed';
  if (now < session.startsAt) return 'upcoming';
  if (now > session.endsAt) return 'completed';
  return 'live';
}

function isJoinWindowOpen(
  session: Pick<ILiveSessionDocument, 'status' | 'startsAt' | 'endsAt'>,
  now: Date = new Date(),
): boolean {
  if (session.status === 'cancelled' || session.status === 'completed') return false;
  const openFrom = new Date(session.startsAt.getTime() - EARLY_JOIN_MS);
  return now >= openFrom && now <= session.endsAt;
}

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 220);
}

type PopulatedSession = {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  platform: string;
  meetingUrl: string;
  status: string;
  course: { _id: mongoose.Types.ObjectId; title: string; slug: string } | null;
  teacher: { _id: mongoose.Types.ObjectId; fullName: string; email: string } | null;
  createdBy?: mongoose.Types.ObjectId;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

function serializeSession(
  session: PopulatedSession,
  options: {
    includeMeetingUrl: boolean;
    canJoin?: boolean;
    accessReason?: string;
    enrolledStudentCount?: number;
  },
) {
  const phase = computeSessionPhase({
    status: session.status as ILiveSessionDocument['status'],
    startsAt: session.startsAt,
    endsAt: session.endsAt,
  });

  return {
    id: session._id.toString(),
    title: session.title,
    description: session.description,
    startsAt: session.startsAt.toISOString(),
    endsAt: session.endsAt.toISOString(),
    platform: session.platform,
    status: session.status,
    phase,
    meetingUrl: options.includeMeetingUrl ? session.meetingUrl : undefined,
    course: session.course
      ? {
          id: session.course._id.toString(),
          title: session.course.title,
          slug: session.course.slug,
        }
      : null,
    teacher: session.teacher
      ? {
          id: session.teacher._id.toString(),
          fullName: session.teacher.fullName,
          email: session.teacher.email,
        }
      : null,
    canJoin: options.canJoin,
    accessReason: options.accessReason,
    enrolledStudentCount: options.enrolledStudentCount,
    cancelledAt: session.cancelledAt?.toISOString(),
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
  };
}

async function populateSession(id: string) {
  return LiveSession.findById(id)
    .populate<{ course: PopulatedSession['course'] }>('course', 'title slug')
    .populate<{ teacher: PopulatedSession['teacher'] }>('teacher', 'fullName email')
    .lean<PopulatedSession>();
}

async function assertCourseAndTeacher(courseId: string, teacherId: string) {
  const [course, teacher] = await Promise.all([
    Course.findById(courseId),
    User.findById(teacherId),
  ]);

  if (!course || course.status === 'archived') {
    throw new ApiError(400, 'Course not found or archived');
  }
  if (!teacher || teacher.role !== 'teacher') {
    throw new ApiError(400, 'Assigned teacher must be an active teacher account');
  }
  if (teacher.status !== 'active') {
    throw new ApiError(400, 'Assigned teacher account is not active');
  }

  return { course, teacher };
}

export async function getLiveSessionFormOptions() {
  const [courses, teachers] = await Promise.all([
    Course.find({ status: { $ne: 'archived' } })
      .sort({ title: 1 })
      .select('title slug status')
      .lean(),
    User.find({ role: 'teacher', status: 'active' })
      .sort({ fullName: 1 })
      .select('fullName email')
      .lean(),
  ]);

  return {
    courses: courses.map((c) => ({
      id: c._id.toString(),
      title: c.title,
      slug: c.slug,
      status: c.status,
    })),
    teachers: teachers.map((t) => ({
      id: t._id.toString(),
      fullName: t.fullName,
      email: t.email,
    })),
    platforms: [
      { id: 'google_meet', label: 'Google Meet' },
      { id: 'zoom', label: 'Zoom' },
      { id: 'microsoft_teams', label: 'Microsoft Teams' },
    ],
  };
}

export async function createCourse(input: {
  title: string;
  slug?: string;
  description?: string;
}) {
  const slug = input.slug || slugify(input.title);
  const existing = await Course.findOne({ slug });
  if (existing) {
    throw new ApiError(409, 'A course with this slug already exists');
  }

  const course = await Course.create({
    title: input.title,
    slug,
    description: input.description || `${input.title} programme`,
    contentOverview: input.description || '',
    duration: 'Monthly access',
    level: 'Beginner',
    learningOutcomes: [],
    topics: [],
    monthlyPriceKes: 3500,
    currency: 'KES',
    status: 'published',
  });

  return {
    id: course._id.toString(),
    title: course.title,
    slug: course.slug,
    description: course.description,
    status: course.status,
  };
}

export async function listCourses() {
  const courses = await Course.find({ status: { $ne: 'archived' } })
    .sort({ title: 1 })
    .lean();
  return courses.map((c) => ({
    id: c._id.toString(),
    title: c.title,
    slug: c.slug,
    description: c.description,
    status: c.status,
  }));
}

export async function createLiveSession(
  input: CreateLiveSessionInput,
  actor: AuthUserContext,
  meta?: { ip?: string; userAgent?: string },
) {
  await assertCourseAndTeacher(input.courseId, input.teacherId);

  const session = await LiveSession.create({
    title: input.title,
    course: input.courseId,
    teacher: input.teacherId,
    description: input.description,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    platform: input.platform,
    meetingUrl: input.meetingUrl,
    status: 'scheduled',
    createdBy: actor.id,
  });

  await writeAuditLog({
    actorId: actor.id,
    action: 'live_session.create',
    resource: `live-session:${session._id.toString()}`,
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
  });

  const { notifyLiveSessionPublished } = await import('../learning/learningService');
  await notifyLiveSessionPublished(session._id.toString(), input.courseId, input.title);

  const populated = await populateSession(session._id.toString());
  if (!populated) {
    throw new ApiError(500, 'Failed to load created session');
  }

  return serializeSession(populated, { includeMeetingUrl: true });
}

export async function updateLiveSession(
  id: string,
  input: UpdateLiveSessionInput,
  actor: AuthUserContext,
  meta?: { ip?: string; userAgent?: string },
) {
  const session = await LiveSession.findById(id);
  if (!session) {
    throw new ApiError(404, 'Live session not found');
  }

  if (input.courseId || input.teacherId) {
    await assertCourseAndTeacher(
      input.courseId ?? session.course.toString(),
      input.teacherId ?? session.teacher.toString(),
    );
  }

  if (input.title !== undefined) session.title = input.title;
  if (input.courseId !== undefined) session.course = new mongoose.Types.ObjectId(input.courseId);
  if (input.teacherId !== undefined) {
    session.teacher = new mongoose.Types.ObjectId(input.teacherId);
  }
  if (input.description !== undefined) session.description = input.description;
  if (input.startsAt !== undefined) session.startsAt = input.startsAt;
  if (input.endsAt !== undefined) session.endsAt = input.endsAt;
  if (input.platform !== undefined) session.platform = input.platform;
  if (input.meetingUrl !== undefined) session.meetingUrl = input.meetingUrl;
  if (input.status !== undefined) {
    session.status = input.status;
    if (input.status === 'cancelled' && !session.cancelledAt) {
      session.cancelledAt = new Date();
    }
  }

  if (session.endsAt <= session.startsAt) {
    throw new ApiError(400, 'Ending time must be after starting time');
  }

  await session.save();

  await writeAuditLog({
    actorId: actor.id,
    action: 'live_session.update',
    resource: `live-session:${id}`,
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
  });

  const populated = await populateSession(id);
  if (!populated) {
    throw new ApiError(404, 'Live session not found');
  }
  return serializeSession(populated, { includeMeetingUrl: true });
}

export async function cancelLiveSession(
  id: string,
  actor: AuthUserContext,
  meta?: { ip?: string; userAgent?: string },
) {
  return updateLiveSession(id, { status: 'cancelled' }, actor, meta);
}

export async function deleteLiveSession(
  id: string,
  actor: AuthUserContext,
  meta?: { ip?: string; userAgent?: string },
) {
  const session = await LiveSession.findByIdAndDelete(id);
  if (!session) {
    throw new ApiError(404, 'Live session not found');
  }

  await writeAuditLog({
    actorId: actor.id,
    action: 'live_session.delete',
    resource: `live-session:${id}`,
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
  });

  return { id };
}

export async function listLiveSessionsForAdmin() {
  const sessions = await LiveSession.find({})
    .sort({ startsAt: -1 })
    .populate<{ course: PopulatedSession['course'] }>('course', 'title slug')
    .populate<{ teacher: PopulatedSession['teacher'] }>('teacher', 'fullName email')
    .lean<PopulatedSession[]>();

  const courseIds = [
    ...new Set(sessions.map((s) => s.course?._id?.toString()).filter(Boolean) as string[]),
  ];
  const counts = await Enrollment.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
    { $match: { course: { $in: courseIds.map((id) => new mongoose.Types.ObjectId(id)) }, status: 'active' } },
    { $group: { _id: '$course', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

  return sessions.map((session) =>
    serializeSession(session, {
      includeMeetingUrl: true,
      enrolledStudentCount: session.course
        ? countMap.get(session.course._id.toString()) ?? 0
        : 0,
    }),
  );
}

export async function listLiveSessionsForTeacher(teacherId: string) {
  const sessions = await LiveSession.find({ teacher: teacherId })
    .sort({ startsAt: -1 })
    .populate<{ course: PopulatedSession['course'] }>('course', 'title slug')
    .populate<{ teacher: PopulatedSession['teacher'] }>('teacher', 'fullName email')
    .lean<PopulatedSession[]>();

  const result = [];
  for (const session of sessions) {
    const enrolledStudentCount = session.course
      ? await Enrollment.countDocuments({
          course: session.course._id,
          status: 'active',
        })
      : 0;
    result.push(
      serializeSession(session, {
        includeMeetingUrl: true,
        enrolledStudentCount,
      }),
    );
  }
  return result;
}

export async function listLiveSessionsForStudent(studentId: string) {
  const enrollments = await Enrollment.find({
    student: studentId,
    status: 'active',
  }).lean();

  if (enrollments.length === 0) {
    return [];
  }

  const courseIds = enrollments.map((e) => e.course);
  const sessions = await LiveSession.find({
    course: { $in: courseIds },
    status: { $ne: 'cancelled' },
  })
    .sort({ startsAt: 1 })
    .populate<{ course: PopulatedSession['course'] }>('course', 'title slug')
    .populate<{ teacher: PopulatedSession['teacher'] }>('teacher', 'fullName email')
    .lean<PopulatedSession[]>();

  const now = new Date();
  const result = [];
  for (const session of sessions) {
    if (!session.course) continue;
    const access = await evaluateStudentLiveSessionAccess(
      studentId,
      session.course._id,
      now,
    );
    const joinOpen = isJoinWindowOpen(
      {
        status: session.status as ILiveSessionDocument['status'],
        startsAt: session.startsAt,
        endsAt: session.endsAt,
      },
      now,
    );
    result.push(
      serializeSession(session, {
        includeMeetingUrl: false,
        canJoin: access.allowed && joinOpen,
        accessReason: access.allowed
          ? joinOpen
            ? undefined
            : 'Join opens 15 minutes before the session starts and closes when it ends.'
          : access.reason,
      }),
    );
  }
  return result;
}

export async function joinLiveSession(
  sessionId: string,
  actor: AuthUserContext,
  meta?: { ip?: string; userAgent?: string },
) {
  const session = await LiveSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Live session not found');
  }

  if (actor.role === 'teacher') {
    if (session.teacher.toString() !== actor.id) {
      throw new ApiError(403, 'You can only join sessions assigned to you');
    }
  } else if (actor.role === 'student') {
    await assertStudentCanAccessCourse(actor.id, session.course);
  } else if (actor.role === 'super_admin') {
    // Staff may open meeting links for support / moderation
  } else {
    throw new ApiError(403, 'Forbidden');
  }

  if (!isJoinWindowOpen(session)) {
    const phase = computeSessionPhase(session);
    if (phase === 'cancelled') {
      throw new ApiError(400, 'This live session has been cancelled');
    }
    if (phase === 'completed') {
      throw new ApiError(400, 'This live session has ended');
    }
    throw new ApiError(
      400,
      'This live session is not open for joining yet. Join opens 15 minutes before start.',
    );
  }

  await writeAuditLog({
    actorId: actor.id,
    action: 'live_session.join',
    resource: `live-session:${sessionId}`,
    success: true,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
  });

  return {
    id: session._id.toString(),
    meetingUrl: session.meetingUrl,
    platform: session.platform,
    title: session.title,
    startsAt: session.startsAt.toISOString(),
    endsAt: session.endsAt.toISOString(),
  };
}
