import { z } from 'zod';

const objectId = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid id');

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long');

export const initiatePaymentSchema = z
  .object({
    courseId: objectId,
    phoneNumber: z.string().trim().min(10).max(15),
  })
  .strict();

export const testPaymentActionSchema = z
  .object({
    paymentId: objectId,
  })
  .strict();

/** Payment-first public registration — creates student + pending manual payment. */
export const registerAndPaySchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    phoneNumber: z.string().trim().min(10).max(15),
    password: passwordSchema,
    courseId: objectId,
    paymentMethod: z.literal('mpesa'),
  })
  .strict();

export const submitTransactionReferenceSchema = z
  .object({
    paymentId: objectId,
    transactionReference: z
      .string()
      .trim()
      .min(5)
      .max(64)
      .regex(/^[A-Za-z0-9_-]+$/, 'Enter a valid M-Pesa transaction reference'),
  })
  .strict();

export const adminVerifyPaymentSchema = z
  .object({
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export const adminRejectPaymentSchema = z
  .object({
    reason: z.string().trim().min(3).max(500),
  })
  .strict();

export const updateCoursePricingSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    monthlyPriceKes: z.number().int().min(0).max(1_000_000).optional(),
    description: z.string().trim().max(4000).optional(),
    status: z.enum(['draft', 'published', 'archived']).optional(),
    duration: z.string().trim().max(120).optional(),
    level: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional(),
  })
  .strict();

export type InitiatePaymentInput = z.infer<typeof initiatePaymentSchema>;
export type TestPaymentActionInput = z.infer<typeof testPaymentActionSchema>;
export type RegisterAndPayInput = z.infer<typeof registerAndPaySchema>;
export type SubmitTransactionReferenceInput = z.infer<typeof submitTransactionReferenceSchema>;
export type UpdateCoursePricingInput = z.infer<typeof updateCoursePricingSchema>;
