import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { Assignment, AssignmentSubmission } from '../../models/Assignment';
import { Certificate } from '../../models/Certificate';
import { Course } from '../../models/Course';
import { CourseMaterial } from '../../models/CourseMaterial';
import { Enrollment } from '../../models/Enrollment';
import { Lesson } from '../../models/Lesson';
import { LessonProgress } from '../../models/LessonProgress';
import { LiveSession } from '../../models/LiveSession';
import { Quiz, QuizAttempt } from '../../models/Quiz';
import type { AuthUserContext } from '../../types';
import { ApiError } from '../../utils/ApiError';
import { assertCourseAccess } from '../access/courseAccess';
import { writeAuditLog } from '../audit/auditService';
import { notifyUser } from '../notifications/notificationService';
import { env } from '../../config/env';

function materialDirectory(): string {
  return env.materialStorageDir;
}

function storedPdfPath(storedName: string): string {
  if (!/^[a-f0-9]{32}\.pdf$/.test(storedName)) {
    throw new ApiError(400, 'Stored file name is not valid');
  }
  const root = materialDirectory();
  const filePath = path.resolve(root, storedName);
  if (!filePath.startsWith(`${root}${path.sep}`)) {
    throw new ApiError(400, 'Stored file path is not valid');
  }
  return filePath;
}

function serializeMaterial(doc: {
  _id: { toString(): string };
  course: { toString(): string };
  lesson?: { toString(): string } | null;
  title: string;
  description: string;
  topic: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  isPublished: boolean;
  createdAt: Date;
}) {
  return {
    id: doc._id.toString(),
    courseId: doc.course.toString(),
    lessonId: doc.lesson?.toString(),
    title: doc.title,
    description: doc.description,
    topic: doc.topic,
    originalName: doc.originalName,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    isPublished: doc.isPublished,
    uploadedAt: doc.createdAt.toISOString(),
  };
}

async function assertCanManageCourse(actor: AuthUserContext, courseId: string) {
  if (actor.role === 'super_admin') return;
  if (actor.role !== 'teacher') {
    throw new ApiError(403, 'Only Super Admin or an assigned teacher can manage this course');
  }
  const onCourse = await Course.exists({ _id: courseId, teacherIds: actor.id });
  const assignedSession = await LiveSession.exists({
    course: courseId,
    teacher: actor.id,
    status: { $ne: 'cancelled' },
  });
  if (!onCourse && !assignedSession) {
    throw new ApiError(403, 'You are not assigned to this course');
  }
}

async function notifyEnrolled(courseId: string, kind: 'material_published' | 'assignment_published' | 'live_session_published', title: string, body: string, dedupeKey: string) {
  const enrolments = await Enrollment.find({ course: courseId, status: 'active' }).select('student').lean();
  for (const row of enrolments) {
    await notifyUser(row.student.toString(), kind, title, body, `${dedupeKey}:${row.student.toString()}`);
  }
}

export async function saveCoursePdf(
  actor: AuthUserContext,
  input: {
    courseId: string;
    lessonId?: string;
    title: string;
    description?: string;
    topic?: string;
    originalName: string;
    buffer: Buffer;
  },
) {
  if (actor.role !== 'super_admin') {
    throw new ApiError(403, 'Only Super Admin can upload course PDFs');
  }
  const course = await Course.findById(input.courseId);
  if (!course) throw new ApiError(404, 'Course not found');
  if (!input.buffer.subarray(0, 5).equals(Buffer.from('%PDF-'))) {
    throw new ApiError(400, 'Only PDF files can be uploaded');
  }
  await fs.mkdir(materialDirectory(), { recursive: true });
  const storedName = `${crypto.randomBytes(16).toString('hex')}.pdf`;
  await fs.writeFile(storedPdfPath(storedName), input.buffer);
  const doc = await CourseMaterial.create({
    course: course._id,
    lesson: input.lessonId || undefined,
    title: input.title.trim(),
    description: input.description?.trim() ?? '',
    topic: input.topic?.trim() || 'General',
    originalName: input.originalName,
    storedName,
    mimeType: 'application/pdf',
    sizeBytes: input.buffer.length,
    isPublished: false,
    uploadedBy: actor.id,
  });
  await writeAuditLog({
    actorId: actor.id,
    action: 'material.upload',
    resource: `material:${doc._id.toString()}`,
    success: true,
  });
  return serializeMaterial(doc);
}

export async function updateCourseMaterial(
  actor: AuthUserContext,
  id: string,
  input: { title?: string; description?: string; topic?: string; lessonId?: string | null; isPublished?: boolean },
) {
  if (actor.role !== 'super_admin') throw new ApiError(403, 'Only Super Admin can manage PDFs');
  const doc = await CourseMaterial.findById(id);
  if (!doc) throw new ApiError(404, 'Material not found');
  const wasPublished = doc.isPublished;
  if (input.title !== undefined) doc.title = input.title;
  if (input.description !== undefined) doc.description = input.description;
  if (input.topic !== undefined) doc.topic = input.topic;
  if (input.lessonId !== undefined) {
    doc.lesson = input.lessonId ? new mongoose.Types.ObjectId(input.lessonId) : undefined;
  }
  if (input.isPublished !== undefined) doc.isPublished = input.isPublished;
  await doc.save();
  if (!wasPublished && doc.isPublished) {
    await notifyEnrolled(
      doc.course.toString(),
      'material_published',
      'New PDF published',
      `${doc.title} is available in your course materials.`,
      `material:${doc._id.toString()}`,
    );
  }
  return serializeMaterial(doc);
}

export async function replaceCoursePdf(actor: AuthUserContext, id: string, originalName: string, buffer: Buffer) {
  if (actor.role !== 'super_admin') throw new ApiError(403, 'Only Super Admin can replace PDFs');
  const doc = await CourseMaterial.findById(id);
  if (!doc) throw new ApiError(404, 'Material not found');
  if (!buffer.subarray(0, 5).equals(Buffer.from('%PDF-'))) {
    throw new ApiError(400, 'Only PDF files can be uploaded');
  }
  const nextName = `${crypto.randomBytes(16).toString('hex')}.pdf`;
  await fs.mkdir(materialDirectory(), { recursive: true });
  await fs.writeFile(storedPdfPath(nextName), buffer);
  const previous = storedPdfPath(doc.storedName);
  doc.storedName = nextName;
  doc.originalName = originalName;
  doc.sizeBytes = buffer.length;
  await doc.save();
  await fs.unlink(previous).catch(() => undefined);
  return serializeMaterial(doc);
}

export async function removeCourseMaterial(actor: AuthUserContext, id: string) {
  if (actor.role !== 'super_admin') throw new ApiError(403, 'Only Super Admin can remove PDFs');
  const doc = await CourseMaterial.findById(id);
  if (!doc) throw new ApiError(404, 'Material not found');
  const referenced = await Assignment.exists({ materialIds: doc._id });
  if (referenced) {
    doc.isPublished = false;
    await doc.save();
    return { removed: false, unpublished: true, id };
  }
  await fs.unlink(storedPdfPath(doc.storedName)).catch(() => undefined);
  await doc.deleteOne();
  return { removed: true, unpublished: false, id };
}

export async function listCourseMaterials(actor: AuthUserContext, courseId?: string) {
  const filter: Record<string, unknown> = {};
  if (courseId) filter.course = courseId;
  if (actor.role === 'student') {
    filter.isPublished = true;
    if (!courseId) throw new ApiError(400, 'Select a course');
    await assertCourseAccess(actor.id, courseId);
  } else if (actor.role === 'teacher') {
    if (!courseId) throw new ApiError(400, 'Select a course');
    await assertCanManageCourse(actor, courseId);
  } else if (actor.role !== 'super_admin') {
    throw new ApiError(403, 'Forbidden');
  }
  const rows = await CourseMaterial.find(filter).sort({ topic: 1, createdAt: -1 });
  return rows.map(serializeMaterial);
}

export async function openCourseMaterial(actor: AuthUserContext, id: string) {
  const doc = await CourseMaterial.findById(id);
  if (!doc) throw new ApiError(404, 'Material not found');
  if (actor.role === 'student') {
    if (!doc.isPublished) throw new ApiError(404, 'Material not found');
    await assertCourseAccess(actor.id, doc.course);
  } else if (actor.role === 'teacher') {
    await assertCanManageCourse(actor, doc.course.toString());
  } else if (actor.role !== 'super_admin') {
    throw new ApiError(403, 'Forbidden');
  }
  const filePath = storedPdfPath(doc.storedName);
  await fs.access(filePath);
  return { filePath, downloadName: doc.originalName, mimeType: doc.mimeType };
}

export async function createAssignment(
  actor: AuthUserContext,
  input: {
    courseId: string;
    title: string;
    description?: string;
    deadline: Date;
    materialIds?: string[];
    maxMarks?: number;
  },
) {
  await assertCanManageCourse(actor, input.courseId);
  const doc = await Assignment.create({
    course: input.courseId,
    title: input.title.trim(),
    description: input.description?.trim() ?? '',
    deadline: input.deadline,
    materialIds: input.materialIds ?? [],
    maxMarks: input.maxMarks ?? 100,
    isPublished: true,
    createdBy: actor.id,
  });
  await notifyEnrolled(
    input.courseId,
    'assignment_published',
    'New assignment',
    `${doc.title} is now available.`,
    `assignment:${doc._id.toString()}`,
  );
  return {
    id: doc._id.toString(),
    courseId: doc.course.toString(),
    title: doc.title,
    description: doc.description,
    deadline: doc.deadline.toISOString(),
    maxMarks: doc.maxMarks,
  };
}

export async function listAssignments(actor: AuthUserContext, courseId?: string) {
  const filter: Record<string, unknown> = {};
  if (actor.role === 'student') {
    if (!courseId) throw new ApiError(400, 'Select a course');
    await assertCourseAccess(actor.id, courseId);
    filter.course = courseId;
    filter.isPublished = true;
  } else if (actor.role === 'teacher') {
    if (!courseId) throw new ApiError(400, 'Select a course');
    await assertCanManageCourse(actor, courseId);
    filter.course = courseId;
  } else if (actor.role === 'super_admin') {
    if (courseId) filter.course = courseId;
  } else {
    throw new ApiError(403, 'Forbidden');
  }
  const rows = await Assignment.find(filter).sort({ deadline: 1 });
  return rows.map((row) => ({
    id: row._id.toString(),
    courseId: row.course.toString(),
    title: row.title,
    description: row.description,
    deadline: row.deadline.toISOString(),
    maxMarks: row.maxMarks,
    materialIds: row.materialIds.map((id) => id.toString()),
  }));
}

export async function submitAssignment(actor: AuthUserContext, assignmentId: string, text: string) {
  if (actor.role !== 'student') throw new ApiError(403, 'Only students can submit assignments');
  const assignment = await Assignment.findById(assignmentId);
  if (!assignment || !assignment.isPublished) throw new ApiError(404, 'Assignment not found');
  if (assignment.deadline.getTime() < Date.now()) {
    throw new ApiError(400, 'The assignment deadline has passed');
  }
  await assertCourseAccess(actor.id, assignment.course);
  const submission = await AssignmentSubmission.findOneAndUpdate(
    { assignment: assignment._id, student: actor.id },
    { $set: { text: text.trim(), submittedAt: new Date() } },
    { upsert: true, new: true },
  );
  return {
    id: submission._id.toString(),
    assignmentId,
    submittedAt: submission.submittedAt.toISOString(),
  };
}

export async function createQuiz(
  actor: AuthUserContext,
  input: {
    courseId: string;
    title: string;
    passingScore: number;
    questions: Array<{ prompt: string; options: string[]; correctIndex: number; marks: number }>;
  },
) {
  await assertCanManageCourse(actor, input.courseId);
  if (input.questions.length === 0) throw new ApiError(400, 'Add at least one question');
  const quiz = await Quiz.create({
    course: input.courseId,
    title: input.title.trim(),
    passingScore: input.passingScore,
    questions: input.questions,
    isPublished: true,
    createdBy: actor.id,
  });
  return { id: quiz._id.toString(), title: quiz.title, passingScore: quiz.passingScore };
}

export async function listQuizzes(actor: AuthUserContext, courseId: string) {
  if (actor.role === 'student') await assertCourseAccess(actor.id, courseId);
  else if (actor.role === 'teacher') await assertCanManageCourse(actor, courseId);
  const rows = await Quiz.find({ course: courseId, isPublished: true });
  return rows.map((quiz) => ({
    id: quiz._id.toString(),
    title: quiz.title,
    passingScore: quiz.passingScore,
    questions: quiz.questions.map((q) => ({
      prompt: q.prompt,
      options: q.options,
      marks: q.marks,
    })),
  }));
}

export async function attemptQuiz(actor: AuthUserContext, quizId: string, answers: number[]) {
  if (actor.role !== 'student') throw new ApiError(403, 'Only students can attempt quizzes');
  const quiz = await Quiz.findById(quizId);
  if (!quiz || !quiz.isPublished) throw new ApiError(404, 'Quiz not found');
  await assertCourseAccess(actor.id, quiz.course);
  if (answers.length !== quiz.questions.length) {
    throw new ApiError(400, 'Answer every question');
  }
  let score = 0;
  let maxScore = 0;
  quiz.questions.forEach((question, index) => {
    maxScore += question.marks;
    if (answers[index] === question.correctIndex) score += question.marks;
  });
  const passed = score >= quiz.passingScore;
  const attempt = await QuizAttempt.create({
    quiz: quiz._id,
    student: actor.id,
    answers,
    score,
    maxScore,
    passed,
    submittedAt: new Date(),
  });
  return {
    id: attempt._id.toString(),
    score,
    maxScore,
    passed,
    passingScore: quiz.passingScore,
  };
}

export async function markLessonComplete(actor: AuthUserContext, lessonId: string) {
  if (actor.role !== 'student') throw new ApiError(403, 'Only students record lesson progress');
  const lesson = await Lesson.findById(lessonId);
  if (!lesson || !lesson.isPublished) throw new ApiError(404, 'Lesson not found');
  await assertCourseAccess(actor.id, lesson.course);
  await LessonProgress.updateOne(
    { student: actor.id, lesson: lesson._id },
    { $setOnInsert: { course: lesson.course, completedAt: new Date() } },
    { upsert: true },
  );
  return courseProgress(actor, lesson.course.toString());
}

export async function courseProgress(actor: AuthUserContext, courseId: string) {
  if (actor.role === 'student') await assertCourseAccess(actor.id, courseId);
  const [lessons, done, assignments, submissions, quizzes, passes] = await Promise.all([
    Lesson.countDocuments({ course: courseId, isPublished: true }),
    LessonProgress.countDocuments({ student: actor.id, course: courseId }),
    Assignment.countDocuments({ course: courseId, isPublished: true }),
    AssignmentSubmission.countDocuments({
      student: actor.id,
      assignment: { $in: await Assignment.find({ course: courseId }).distinct('_id') },
    }),
    Quiz.countDocuments({ course: courseId, isPublished: true }),
    QuizAttempt.countDocuments({
      student: actor.id,
      passed: true,
      quiz: { $in: await Quiz.find({ course: courseId }).distinct('_id') },
    }),
  ]);
  return {
    courseId,
    lessons,
    lessonsCompleted: done,
    assignments,
    assignmentsSubmitted: submissions,
    quizzes,
    quizzesPassed: passes,
  };
}

export async function completionGaps(studentId: string, courseId: string) {
  const progress = await courseProgress({ id: studentId, role: 'student' } as AuthUserContext, courseId);
  const gaps: string[] = [];
  if (progress.lessons > 0 && progress.lessonsCompleted < progress.lessons) {
    gaps.push('Complete every published lesson');
  }
  if (progress.assignments > 0 && progress.assignmentsSubmitted < progress.assignments) {
    gaps.push('Submit every published assignment');
  }
  if (progress.quizzes > 0 && progress.quizzesPassed < progress.quizzes) {
    gaps.push('Pass every published quiz');
  }
  if (progress.lessons + progress.assignments + progress.quizzes === 0) {
    gaps.push('The course has no published completion activities yet');
  }
  return gaps;
}

export async function issueCertificate(actor: AuthUserContext, courseId: string, studentId: string) {
  if (actor.role !== 'super_admin') {
    throw new ApiError(403, 'Only Super Admin can issue certificates');
  }
  await assertCourseAccess(studentId, courseId);
  const gaps = await completionGaps(studentId, courseId);
  if (gaps.length > 0) {
    throw new ApiError(400, `Certificate requirements are not met: ${gaps.join('; ')}`);
  }
  const existing = await Certificate.findOne({ student: studentId, course: courseId });
  if (existing) {
    return {
      id: existing._id.toString(),
      verificationCode: existing.verificationCode,
      issuedAt: existing.issuedAt.toISOString(),
      alreadyIssued: true,
    };
  }
  const certificate = await Certificate.create({
    student: studentId,
    course: courseId,
    verificationCode: crypto.randomBytes(8).toString('hex'),
    issuedBy: actor.id,
    issuedAt: new Date(),
    requirementsMet: ['lessons', 'assignments', 'quizzes'],
  });
  await writeAuditLog({
    actorId: actor.id,
    action: 'certificate.issue',
    resource: `certificate:${certificate._id.toString()}`,
    success: true,
    metadata: { studentId, courseId },
  });
  return {
    id: certificate._id.toString(),
    verificationCode: certificate.verificationCode,
    issuedAt: certificate.issuedAt.toISOString(),
    alreadyIssued: false,
  };
}

export async function listMyCertificates(studentId: string) {
  const rows = await Certificate.find({ student: studentId }).populate('course', 'title').lean();
  return rows.map((row) => ({
    id: row._id.toString(),
    verificationCode: row.verificationCode,
    issuedAt: row.issuedAt.toISOString(),
    course: row.course && typeof row.course === 'object' && 'title' in row.course ? row.course.title : '',
  }));
}

function pdfText(value: string): string {
  return value.replace(/[^\x20-\x7E]/g, ' ').replace(/[()\\]/g, ' ').slice(0, 120);
}

function renderCertificatePdf(lines: string[]): Buffer {
  const commands = lines
    .map((line, index) => `BT /F1 16 Tf 72 ${720 - index * 28} Td (${pdfText(line)}) Tj ET`)
    .join('\n');
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    `3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj`,
    `4 0 obj << /Length ${Buffer.byteLength(commands)} >> stream\n${commands}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ];
  let body = '%PDF-1.4\n';
  const offsets = [0];
  for (const object of objects) {
    offsets.push(Buffer.byteLength(body));
    body += `${object}\n`;
  }
  const xref = Buffer.byteLength(body);
  body += `xref\n0 ${objects.length + 1}\n`;
  body += '0000000000 65535 f \n';
  for (const offset of offsets.slice(1)) {
    body += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(body);
}

export async function downloadCertificatePdf(actor: AuthUserContext, certificateId: string) {
  const row = await Certificate.findById(certificateId).populate('course', 'title').populate('student', 'fullName');
  if (!row) throw new ApiError(404, 'Certificate not found');
  const studentRef = row.student as { _id?: { toString(): string } };
  const ownerId = studentRef._id ? studentRef._id.toString() : String(row.student);
  if (actor.role === 'student' && ownerId !== actor.id) {
    throw new ApiError(403, 'You can only download your own certificate');
  }
  if (actor.role !== 'student' && actor.role !== 'super_admin') {
    throw new ApiError(403, 'Forbidden');
  }
  const course = row.course as { title?: string };
  const student = row.student as { fullName?: string };
  return renderCertificatePdf([
    'Data Analytic Solution Institute',
    'Course completion certificate',
    `Student: ${student.fullName ?? ''}`,
    `Course: ${course.title ?? ''}`,
    `Verification ID: ${row.verificationCode}`,
    `Issued: ${row.issuedAt.toISOString()}`,
  ]);
}

export async function verifyCertificate(code: string) {
  const row = await Certificate.findOne({ verificationCode: code })
    .populate('course', 'title')
    .populate('student', 'fullName')
    .lean();
  if (!row) throw new ApiError(404, 'Certificate not found');
  const course = row.course as { title?: string } | null;
  const student = row.student as { fullName?: string } | null;
  return {
    verificationCode: row.verificationCode,
    course: course?.title ?? '',
    student: student?.fullName ?? '',
    issuedAt: row.issuedAt.toISOString(),
  };
}

export async function notifyLiveSessionPublished(sessionId: string, courseId: string, title: string) {
  await notifyEnrolled(
    courseId,
    'live_session_published',
    'New live class',
    `${title} has been scheduled. The meeting link is available only with active course access during the join window.`,
    `live:${sessionId}`,
  );
}
