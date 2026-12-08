import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .regex(/[A-Za-z]/, 'Password must include a letter')
  .regex(/\d/, 'Password must include a number');

const phoneSchema = z
  .string()
  .trim()
  .regex(/^(?:\+?254|0)7\d{8}$/, 'Enter a valid Kenyan phone number');

/** Public registration accepts only student identity fields — role cannot be supplied. */
export const registerStudentSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    phoneNumber: phoneSchema,
    password: passwordSchema,
    passwordConfirm: z.string().optional(),
  })
  .strict()
  .refine((value) => value.passwordConfirm === undefined || value.passwordConfirm === value.password, {
    message: 'Password confirmation does not match',
    path: ['passwordConfirm'],
  });

export const registerTeacherSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    phoneNumber: phoneSchema,
    password: passwordSchema,
    passwordConfirm: z.string().min(8),
    qualifications: z.string().trim().min(2).max(2000),
    teachingExperience: z.string().trim().min(2).max(2000),
    specialization: z.string().trim().min(2).max(500),
    applicationNote: z.string().trim().max(2000).optional(),
  })
  .strict()
  .refine((value) => value.passwordConfirm === value.password, {
    message: 'Password confirmation does not match',
    path: ['passwordConfirm'],
  });

/** Login accepts email or Kenyan phone number. */
export const loginSchema = z
  .object({
    email: z.string().trim().min(3).max(254),
    password: z.string().min(1, 'Password is required').max(128),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: z.string().trim().email().max(254),
  })
  .strict();

export const reviewTeacherSchema = z
  .object({
    reason: z.string().trim().min(3).max(500).optional(),
    confirm: z.literal(true),
  })
  .strict();

export const managedUserStatusSchema = z
  .object({
    status: z.enum(['active', 'suspended']),
    confirm: z.literal(true),
  })
  .strict();

export const inviteSuperAdminSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    password: passwordSchema,
    confirm: z.literal(true),
  })
  .strict();

export const assignCourseTeachersSchema = z
  .object({
    teacherIds: z.array(z.string().regex(/^[a-fA-F0-9]{24}$/)).max(20),
    confirm: z.literal(true),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(32).max(200),
    password: passwordSchema,
  })
  .strict();

export const initialSuperAdminPreviewSchema = z
  .object({
    token: z.string().trim().min(16).max(200),
  })
  .strict();

export const initialSuperAdminSetupSchema = z
  .object({
    token: z.preprocess(
      (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
      z.string().trim().min(16).max(200).optional(),
    ),
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    password: passwordSchema,
    passwordConfirm: z.string().min(8),
  })
  .strict()
  .refine((value) => value.passwordConfirm === value.password, {
    message: 'Password confirmation does not match',
    path: ['passwordConfirm'],
  });

export type RegisterStudentInput = z.infer<typeof registerStudentSchema>;
export type RegisterTeacherInput = z.infer<typeof registerTeacherSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
