import type { Response } from 'express';
import type { AuthRequest } from '../../types';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiError } from '../../utils/ApiError';
import {
  cancelLiveSession,
  createCourse,
  createLiveSession,
  deleteLiveSession,
  getLiveSessionFormOptions,
  joinLiveSession,
  listCourses,
  listLiveSessionsForAdmin,
  listLiveSessionsForStudent,
  listLiveSessionsForTeacher,
  updateLiveSession,
} from '../../services/live-sessions/liveSessionService';

function requestMeta(req: AuthRequest) {
  return {
    ip: req.ip,
    userAgent: req.get('user-agent') ?? undefined,
  };
}

function requireUser(req: AuthRequest) {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required');
  }
  return req.user;
}

function paramId(value: string | string[] | undefined): string {
  const id = Array.isArray(value) ? value[0] : value;
  if (!id) {
    throw new ApiError(400, 'Session id is required');
  }
  return id;
}

export const listSessions = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  let data;

  if (user.role === 'admin' || user.role === 'super_admin') {
    data = await listLiveSessionsForAdmin();
  } else if (user.role === 'teacher') {
    data = await listLiveSessionsForTeacher(user.id);
  } else if (user.role === 'student') {
    data = await listLiveSessionsForStudent(user.id);
  } else {
    throw new ApiError(403, 'Forbidden');
  }

  res.status(200).json({
    success: true,
    message: 'Live sessions',
    data: { sessions: data },
  });
});

export const createSession = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const session = await createLiveSession(req.body, user, requestMeta(req));
  res.status(201).json({
    success: true,
    message: 'Live session created',
    data: { session },
  });
});

export const updateSession = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const session = await updateLiveSession(paramId(req.params.id), req.body, user, requestMeta(req));
  res.status(200).json({
    success: true,
    message: 'Live session updated',
    data: { session },
  });
});

export const cancelSession = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const session = await cancelLiveSession(paramId(req.params.id), user, requestMeta(req));
  res.status(200).json({
    success: true,
    message: 'Live session cancelled',
    data: { session },
  });
});

export const removeSession = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const result = await deleteLiveSession(paramId(req.params.id), user, requestMeta(req));
  res.status(200).json({
    success: true,
    message: 'Live session deleted',
    data: result,
  });
});

export const joinSession = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = requireUser(req);
  const result = await joinLiveSession(paramId(req.params.id), user, requestMeta(req));
  res.status(200).json({
    success: true,
    message: 'Join link issued',
    data: result,
  });
});

export const formOptions = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const data = await getLiveSessionFormOptions();
  res.status(200).json({
    success: true,
    message: 'Live session form options',
    data,
  });
});

export const listCourseOptions = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const courses = await listCourses();
  res.status(200).json({
    success: true,
    message: 'Courses',
    data: { courses },
  });
});

export const createCourseHandler = asyncHandler(async (req: AuthRequest, res: Response) => {
  const course = await createCourse(req.body);
  res.status(201).json({
    success: true,
    message: 'Course created',
    data: { course },
  });
});
