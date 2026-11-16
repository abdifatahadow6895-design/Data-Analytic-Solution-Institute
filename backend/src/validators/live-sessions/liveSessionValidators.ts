import { z } from 'zod';

const objectId = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid id');

const meetingPlatform = z.enum(['google_meet', 'zoom', 'microsoft_teams']);

const httpUrl = z
  .string()
  .trim()
  .url('Meeting URL must be a valid URL')
  .max(2000)
  .refine((value) => /^https?:\/\//i.test(value), 'Meeting URL must use http or https');

export const createLiveSessionSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    courseId: objectId,
    teacherId: objectId,
    description: z.string().trim().min(10).max(4000),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    platform: meetingPlatform,
    meetingUrl: httpUrl,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.endsAt <= data.startsAt) {
      ctx.addIssue({
        code: 'custom',
        path: ['endsAt'],
        message: 'Ending time must be after starting time',
      });
    }
  });

export const updateLiveSessionSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    courseId: objectId.optional(),
    teacherId: objectId.optional(),
    description: z.string().trim().min(10).max(4000).optional(),
    startsAt: z.coerce.date().optional(),
    endsAt: z.coerce.date().optional(),
    platform: meetingPlatform.optional(),
    meetingUrl: httpUrl.optional(),
    status: z.enum(['scheduled', 'cancelled', 'completed']).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.startsAt && data.endsAt && data.endsAt <= data.startsAt) {
      ctx.addIssue({
        code: 'custom',
        path: ['endsAt'],
        message: 'Ending time must be after starting time',
      });
    }
  });

export const createCourseSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    slug: z
      .string()
      .trim()
      .min(3)
      .max(220)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case')
      .optional(),
    description: z.string().trim().max(2000).optional(),
  })
  .strict();

export type CreateLiveSessionInput = z.infer<typeof createLiveSessionSchema>;
export type UpdateLiveSessionInput = z.infer<typeof updateLiveSessionSchema>;
export type CreateCourseInput = z.infer<typeof createCourseSchema>;
