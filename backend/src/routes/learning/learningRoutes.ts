import fs from 'node:fs';
import path from 'node:path';
import { Router, type NextFunction, type Response } from 'express';
import multer from 'multer';
import { authenticate, authorize } from '../../middleware/auth';
import type { AuthRequest } from '../../types';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiError } from '../../utils/ApiError';
import {
  attemptQuiz,
  createAssignment,
  createQuiz,
  issueCertificate,
  listAssignments,
  listCourseMaterials,
  downloadCertificatePdf,
  listMyCertificates,
  listQuizzes,
  markLessonComplete,
  openCourseMaterial,
  removeCourseMaterial,
  replaceCoursePdf,
  saveCoursePdf,
  submitAssignment,
  updateCourseMaterial,
  verifyCertificate,
  courseProgress,
} from '../../services/learning/learningService';
import { runSubscriptionNotificationSweep } from '../../services/notifications/subscriptionSweep';
import { validateBody } from '../../middleware/validate';
import {
  createAssignmentSchema,
  createQuizSchema,
  updateMaterialSchema,
} from '../../validators/learning/learningValidators';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter(_req, file, callback) {
    const name = file.originalname.toLowerCase();
    if (file.mimetype !== 'application/pdf' && !name.endsWith('.pdf')) {
      callback(new ApiError(400, 'Only PDF files can be uploaded'));
      return;
    }
    callback(null, true);
  },
});

function pdfUpload(req: AuthRequest, res: Response, next: NextFunction) {
  upload.single('file')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    const code = typeof err === 'object' && err && 'code' in err ? String(err.code) : '';
    next(new ApiError(400, code === 'LIMIT_FILE_SIZE' ? 'PDF must be 15 MB or smaller' : 'Only PDF files can be uploaded'));
  });
}

const router = Router();

function actor(req: AuthRequest) {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  return req.user;
}

router.post(
  '/materials',
  authenticate,
  authorize('super_admin'),
  pdfUpload,
  asyncHandler(async (req: AuthRequest, res) => {
    if (!req.file) throw new ApiError(400, 'Attach a PDF file');
    const material = await saveCoursePdf(actor(req), {
      courseId: String(req.body.courseId ?? ''),
      lessonId: req.body.lessonId ? String(req.body.lessonId) : undefined,
      title: String(req.body.title ?? ''),
      description: req.body.description ? String(req.body.description) : undefined,
      topic: req.body.topic ? String(req.body.topic) : undefined,
      originalName: req.file.originalname,
      buffer: req.file.buffer,
    });
    res.status(201).json({ success: true, data: { material } });
  }),
);

router.get(
  '/materials',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const materials = await listCourseMaterials(
      actor(req),
      req.query.courseId ? String(req.query.courseId) : undefined,
    );
    res.status(200).json({ success: true, data: { materials } });
  }),
);

router.patch(
  '/materials/:id',
  authenticate,
  authorize('super_admin'),
  validateBody(updateMaterialSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const material = await updateCourseMaterial(actor(req), String(req.params.id), req.body);
    res.status(200).json({ success: true, data: { material } });
  }),
);

router.put(
  '/materials/:id/file',
  authenticate,
  authorize('super_admin'),
  pdfUpload,
  asyncHandler(async (req: AuthRequest, res) => {
    if (!req.file) throw new ApiError(400, 'Attach a PDF file');
    const material = await replaceCoursePdf(
      actor(req),
      String(req.params.id),
      req.file.originalname,
      req.file.buffer,
    );
    res.status(200).json({ success: true, data: { material } });
  }),
);

router.delete(
  '/materials/:id',
  authenticate,
  authorize('super_admin'),
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await removeCourseMaterial(actor(req), String(req.params.id));
    res.status(200).json({ success: true, data: result });
  }),
);

router.get(
  '/materials/:id/file',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const file = await openCourseMaterial(actor(req), String(req.params.id));
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${path.basename(file.downloadName).replace(/"/g, '')}"`,
    );
    fs.createReadStream(file.filePath).pipe(res);
  }),
);

router.post(
  '/assignments',
  authenticate,
  authorize('super_admin', 'teacher'),
  validateBody(createAssignmentSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const assignment = await createAssignment(actor(req), {
      courseId: req.body.courseId,
      title: req.body.title,
      description: req.body.description,
      deadline: new Date(req.body.deadline),
      materialIds: req.body.materialIds,
      maxMarks: req.body.maxMarks,
    });
    res.status(201).json({ success: true, data: { assignment } });
  }),
);

router.get(
  '/assignments',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const assignments = await listAssignments(
      actor(req),
      req.query.courseId ? String(req.query.courseId) : undefined,
    );
    res.status(200).json({ success: true, data: { assignments } });
  }),
);

router.post(
  '/assignments/:id/submit',
  authenticate,
  authorize('student'),
  asyncHandler(async (req: AuthRequest, res) => {
    const submission = await submitAssignment(actor(req), String(req.params.id), String(req.body.text ?? ''));
    res.status(201).json({ success: true, data: { submission } });
  }),
);

router.post(
  '/quizzes',
  authenticate,
  authorize('super_admin', 'teacher'),
  validateBody(createQuizSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const quiz = await createQuiz(actor(req), req.body);
    res.status(201).json({ success: true, data: { quiz } });
  }),
);

router.get(
  '/quizzes',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const quizzes = await listQuizzes(actor(req), String(req.query.courseId ?? ''));
    res.status(200).json({ success: true, data: { quizzes } });
  }),
);

router.post(
  '/quizzes/:id/attempt',
  authenticate,
  authorize('student'),
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await attemptQuiz(actor(req), String(req.params.id), req.body.answers ?? []);
    res.status(201).json({ success: true, data: result });
  }),
);

router.post(
  '/lessons/:id/complete',
  authenticate,
  authorize('student'),
  asyncHandler(async (req: AuthRequest, res) => {
    const progress = await markLessonComplete(actor(req), String(req.params.id));
    res.status(200).json({ success: true, data: { progress } });
  }),
);

router.get(
  '/progress',
  authenticate,
  authorize('student'),
  asyncHandler(async (req: AuthRequest, res) => {
    const progress = await courseProgress(actor(req), String(req.query.courseId ?? ''));
    res.status(200).json({ success: true, data: { progress } });
  }),
);

router.post(
  '/certificates',
  authenticate,
  authorize('super_admin'),
  asyncHandler(async (req: AuthRequest, res) => {
    const certificate = await issueCertificate(actor(req), req.body.courseId, req.body.studentId);
    res.status(201).json({ success: true, data: { certificate } });
  }),
);

router.get(
  '/certificates/mine',
  authenticate,
  authorize('student'),
  asyncHandler(async (req: AuthRequest, res) => {
    const certificates = await listMyCertificates(actor(req).id);
    res.status(200).json({ success: true, data: { certificates } });
  }),
);

router.get(
  '/certificates/verify/:code',
  asyncHandler(async (req, res) => {
    const certificate = await verifyCertificate(String(req.params.code));
    res.status(200).json({ success: true, data: { certificate } });
  }),
);

router.get(
  '/certificates/:id/file',
  authenticate,
  authorize('student', 'super_admin'),
  asyncHandler(async (req: AuthRequest, res) => {
    const pdf = await downloadCertificatePdf(actor(req), String(req.params.id));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="dasi-certificate.pdf"');
    res.status(200).send(pdf);
  }),
);

router.post(
  '/notifications/sweep',
  authenticate,
  authorize('super_admin'),
  asyncHandler(async (_req, res) => {
    const result = await runSubscriptionNotificationSweep();
    res.status(200).json({ success: true, data: result });
  }),
);

export default router;
