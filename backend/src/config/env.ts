import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5173,http://localhost:5175'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  BOOTSTRAP_SUPER_ADMIN_EMAIL: z.string().email().optional(),
  BOOTSTRAP_SUPER_ADMIN_PASSWORD: z.string().min(12).optional(),
  BOOTSTRAP_SUPER_ADMIN_FULL_NAME: z.string().min(2).optional(),
  /** M-Pesa Daraja credentials — when incomplete, payments run in labelled test mode */
  MPESA_CONSUMER_KEY: z.string().optional(),
  MPESA_CONSUMER_SECRET: z.string().optional(),
  MPESA_PASSKEY: z.string().optional(),
  MPESA_SHORTCODE: z.string().optional(),
  MPESA_CALLBACK_URL: z.string().url().optional(),
  MPESA_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
  /** Manual Send Money recipient shown to students (default institutional number) */
  MPESA_MANUAL_RECIPIENT: z.string().default('0715238217'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

const mpesaCredentialsComplete = Boolean(
  data.MPESA_CONSUMER_KEY &&
    data.MPESA_CONSUMER_SECRET &&
    data.MPESA_PASSKEY &&
    data.MPESA_SHORTCODE &&
    data.MPESA_CALLBACK_URL,
);

/**
 * Validated environment configuration.
 * Secrets are never hardcoded — fail fast if missing/invalid.
 */
export const env = {
  nodeEnv: data.NODE_ENV,
  port: data.PORT,
  mongodbUri: data.MONGODB_URI,
  jwtAccessSecret: data.JWT_ACCESS_SECRET,
  jwtRefreshSecret: data.JWT_REFRESH_SECRET,
  jwtAccessExpiresIn: data.JWT_ACCESS_EXPIRES_IN,
  jwtRefreshExpiresIn: data.JWT_REFRESH_EXPIRES_IN,
  corsOrigin: data.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean),
  cookieSecure: data.COOKIE_SECURE,
  bcryptSaltRounds: data.BCRYPT_SALT_ROUNDS,
  bootstrapSuperAdmin: {
    email: data.BOOTSTRAP_SUPER_ADMIN_EMAIL,
    password: data.BOOTSTRAP_SUPER_ADMIN_PASSWORD,
    fullName: data.BOOTSTRAP_SUPER_ADMIN_FULL_NAME,
  },
  mpesa: {
    consumerKey: data.MPESA_CONSUMER_KEY,
    consumerSecret: data.MPESA_CONSUMER_SECRET,
    passkey: data.MPESA_PASSKEY,
    shortcode: data.MPESA_SHORTCODE,
    callbackUrl: data.MPESA_CALLBACK_URL,
    environment: data.MPESA_ENV,
    /** Live STK only when all Daraja credentials are configured */
    liveEnabled: mpesaCredentialsComplete && data.NODE_ENV === 'production',
    /**
     * Test mode is used when live Daraja credentials are incomplete.
     * Subscriptions still activate only after a verified success callback/simulation —
     * never from frontend-only success messages.
     */
    testMode: !mpesaCredentialsComplete || data.NODE_ENV !== 'production',
    manualRecipient: data.MPESA_MANUAL_RECIPIENT,
  },
  isDev: data.NODE_ENV === 'development',
  isTest: data.NODE_ENV === 'test',
  isProd: data.NODE_ENV === 'production',
} as const;
