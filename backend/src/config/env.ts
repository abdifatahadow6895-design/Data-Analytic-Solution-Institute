import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

function pathResolveMaterial(configured: string | undefined): string {
  const target = configured?.trim() || path.join(process.cwd(), 'storage', 'materials');
  return path.resolve(target);
}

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
  /** Confirmed M-Pesa recipient. Empty until the institution supplies a number beginning with 15. */
  MPESA_MANUAL_RECIPIENT: z.string().optional(),
  /** Persistent directory for private course PDFs. Must survive deploys. */
  MATERIAL_STORAGE_DIR: z.string().min(1).optional(),
  /**
   * Number of trusted reverse-proxy hops. Unset means Express ignores
   * X-Forwarded-For. Render should set this to 1.
   */
  TRUST_PROXY: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

/** Detect development stand-ins without logging the secret itself. */
export function isPlaceholderSecret(value: string): boolean {
  const normalized = value.toLowerCase();
  return (
    normalized.startsWith('dev_') ||
    normalized.includes('change_me') ||
    normalized.includes('changeme') ||
    normalized.includes('placeholder') ||
    normalized.includes('example') ||
    normalized.includes('your_')
  );
}

/** Local and in-memory databases are the only places test payments may run. */
export function isIsolatedDatabaseUri(uri: string): boolean {
  return /localhost|127\.0\.0\.1/i.test(uri);
}

export function trustProxySetting(value: string | undefined): false | number {
  if (!value || value.trim() === '' || value === 'false') return false;
  if (value === 'true') return 1;
  const hops = Number(value);
  // Cap at 1 hop so extra X-Forwarded-For values cannot skip the limiter.
  if (Number.isInteger(hops) && hops === 1) return 1;
  return false;
}

export function securityProblems(input: {
  nodeEnv: 'development' | 'test' | 'production';
  mongodbUri: string;
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  cookieSecure: boolean;
  corsOrigin: string;
  trustProxy?: string;
}): string[] {
  const problems: string[] = [];
  const liveDatabase = !isIsolatedDatabaseUri(input.mongodbUri);
  if (liveDatabase && input.nodeEnv !== 'production') {
    problems.push(
      'A development or test process cannot use the live institution database. Use an isolated database, or start with NODE_ENV=production and production secrets.',
    );
  }
  if (input.nodeEnv === 'production') {
    if (isPlaceholderSecret(input.jwtAccessSecret)) {
      problems.push('JWT_ACCESS_SECRET is a development placeholder');
    }
    if (isPlaceholderSecret(input.jwtRefreshSecret)) {
      problems.push('JWT_REFRESH_SECRET is a development placeholder');
    }
    if (input.jwtAccessSecret === input.jwtRefreshSecret) {
      problems.push('JWT access and refresh secrets must be different');
    }
    if (!input.cookieSecure) {
      problems.push('COOKIE_SECURE must be true when NODE_ENV is production');
    }
    const origins = input.corsOrigin.split(',').map((origin) => origin.trim()).filter(Boolean);
    if (
      origins.length === 0 ||
      origins.some((origin) => !origin.startsWith('https://')) ||
      origins.every((origin) => /localhost|127\.0\.0\.1/.test(origin))
    ) {
      problems.push('CORS_ORIGIN must list the public student and Super Admin HTTPS origins');
    }
    if (trustProxySetting(input.trustProxy) !== 1) {
      problems.push(
        'TRUST_PROXY must be 1 in production so rate limits use the client IP and extra X-Forwarded-For hops cannot bypass them',
      );
    }
  }
  return problems;
}

const startupProblems = securityProblems({
  nodeEnv: data.NODE_ENV,
  mongodbUri: data.MONGODB_URI,
  jwtAccessSecret: data.JWT_ACCESS_SECRET,
  jwtRefreshSecret: data.JWT_REFRESH_SECRET,
  cookieSecure: data.COOKIE_SECURE,
  corsOrigin: data.CORS_ORIGIN,
  trustProxy: data.TRUST_PROXY,
});

if (startupProblems.length > 0) {
  console.error('Refusing to start:');
  for (const problem of startupProblems) console.error(`- ${problem}`);
  process.exit(1);
}

const isolatedDatabase = isIsolatedDatabaseUri(data.MONGODB_URI);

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
  cookieSecure: data.NODE_ENV === 'production' ? true : data.COOKIE_SECURE,
  materialStorageDir: pathResolveMaterial(data.MATERIAL_STORAGE_DIR),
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
     * Student self-complete exists only for the automated test database.
     * A live Atlas URI never enables it, including when NODE_ENV is development.
     */
    testMode: data.NODE_ENV === 'test' && isolatedDatabase,
    manualRecipient: data.MPESA_MANUAL_RECIPIENT?.trim() || '',
  },
  trustProxy: trustProxySetting(data.TRUST_PROXY),
  liveDatabase: !isolatedDatabase,
  isDev: data.NODE_ENV === 'development',
  isTest: data.NODE_ENV === 'test',
  isProd: data.NODE_ENV === 'production',
} as const;
