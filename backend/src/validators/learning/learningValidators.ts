import { z } from 'zod';

const objectId = z.string().trim().regex(/^[a-fA-F0-9]{24}$/, 'Invalid id');

export const createAssignmentSchema = z
  .object({
    courseId: objectId,
    title: z.string().trim().min(2).max(200),
    description: z.string().trim().max(5000).optional(),
    deadline: z.string().datetime(),
    materialIds: z.array(objectId).max(20).optional(),
    maxMarks: z.number().int().min(1).max(1000).optional(),
  })
  .strict();

export const createQuizSchema = z
  .object({
    courseId: objectId,
    title: z.string().trim().min(2).max(200),
    passingScore: z.number().min(0).max(10000),
    questions: z
      .array(
        z
          .object({
            prompt: z.string().trim().min(1).max(1000),
            options: z.array(z.string().trim().min(1).max(500)).min(2).max(8),
            correctIndex: z.number().int().min(0),
            marks: z.number().int().min(1).max(100),
          })
          .strict(),
      )
      .min(1)
      .max(50),
  })
  .strict();

export const updateMaterialSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(5000).optional(),
    topic: z.string().trim().max(200).optional(),
    lessonId: z.string().trim().nullable().optional(),
    isPublished: z.boolean().optional(),
  })
  .strict();
