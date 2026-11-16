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
  // Comma-separated list of allowed browser origins (public, user, admin frontends)
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5173,http://localhost:5175'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  // Optional one-time bootstrap credentials — never used as runtime defaults
  BOOTSTRAP_SUPER_ADMIN_EMAIL: z.string().email().optional(),
  BOOTSTRAP_SUPER_ADMIN_PASSWORD: z.string().min(12).optional(),
  BOOTSTRAP_SUPER_ADMIN_FULL_NAME: z.string().min(2).optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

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
  isDev: data.NODE_ENV === 'development',
  isTest: data.NODE_ENV === 'test',
  isProd: data.NODE_ENV === 'production',
} as const;
