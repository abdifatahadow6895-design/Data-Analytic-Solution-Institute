import { z } from 'zod';

const objectId = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid id');

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long');

const courseSelection = z
  .object({
    courseId: objectId.optional(),
    courseIds: z.array(objectId).min(1).max(20).optional(),
  })
  .refine((v) => (v.courseIds?.length ?? 0) > 0 || Boolean(v.courseId), {
    message: 'Select at least one course',
  });

export const initiatePaymentSchema = courseSelection
  .extend({
    phoneNumber: z.string().trim().min(10).max(15),
  })
  .strict();

export const testPaymentActionSchema = z
  .object({
    paymentId: objectId,
  })
  .strict();

/** Payment-first public registration — student + pending manual payment for selected courses. */
export const registerAndPaySchema = courseSelection
  .extend({
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    phoneNumber: z.string().trim().min(10).max(15),
    password: passwordSchema,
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
    confirm: z.literal(true),
    confirmAccessGrant: z.literal(true),
    transactionReference: z
      .string()
      .trim()
      .min(5)
      .max(64)
      .regex(/^[A-Za-z0-9_-]+$/, 'Re-enter the M-Pesa transaction reference from the statement'),
    amountKes: z.number().int().positive().max(1_000_000),
  })
  .strict();

export const adminRejectPaymentSchema = z
  .object({
    reason: z.string().trim().min(3).max(500),
    confirm: z.literal(true),
  })
  .strict();

export const updatePackageSchema = z
  .object({
    monthlyPackagePriceKes: z.number().int().min(1).max(1_000_000).optional(),
    mpesaManualRecipient: z.string().trim().min(5).max(20).optional(),
    confirmRecipient: z.literal(true).optional(),
  })
  .strict()
  .refine((value) => value.monthlyPackagePriceKes !== undefined || value.mpesaManualRecipient !== undefined, {
    message: 'Provide a package price or a recipient number',
  })
  .refine((value) => value.mpesaManualRecipient === undefined || value.confirmRecipient === true, {
    message: 'Confirm the M-Pesa recipient before saving a change',
    path: ['confirmRecipient'],
  });

export const updateCoursePricingSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    oneTimePriceKes: z.number().int().min(0).max(1_000_000).optional(),
    monthlyPriceKes: z.number().int().min(0).max(1_000_000).optional(),
    pricingModel: z.enum(['one_time', 'monthly']).optional(),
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