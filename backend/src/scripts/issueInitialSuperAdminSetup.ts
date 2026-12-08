/**
 * Issues a one-time initial Super Admin setup link.
 *
 * Usage:
 *   SUPER_ADMIN_APP_URL=https://your-super-admin.example \
 *   npm run setup:initial-super-admin
 *
 * Production requires SUPER_ADMIN_APP_URL as a public HTTPS origin (not localhost).
 * The token is placed in the URL fragment so browsers do not send it as a query
 * parameter or Referer. Only a SHA-256 hash is stored.
 *
 * Do not run against production MongoDB until that connection is explicitly approved.
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { env } from '../config/env';
import { issueInitialSuperAdminSetupToken } from '../services/auth/initialSuperAdminSetup';
import {
  buildInitialSetupUrl,
  resolveSuperAdminSetupOrigin,
} from '../services/auth/superAdminSetupOrigin';

dotenv.config();

async function main() {
  if (/mubarak/i.test(process.env.MONGODB_URI ?? '')) {
    throw new Error('Refusing to run: URI appears to reference Mubarak');
  }

  const origin = resolveSuperAdminSetupOrigin({
    nodeEnv: env.nodeEnv,
    origin: process.env.SUPER_ADMIN_APP_URL,
  });

  await connectDatabase();
  const { rawToken, expiresAt } = await issueInitialSuperAdminSetupToken();
  const url = buildInitialSetupUrl(origin, rawToken);

  console.log('Initial Super Admin setup is ready.');
  console.log(`Expires at: ${expiresAt.toISOString()}`);
  console.log('Send this private link to the institution owner. Do not commit it.');
  console.log(url);
}

void main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await disconnectDatabase();
    }
  });
