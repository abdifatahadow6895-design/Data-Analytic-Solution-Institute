import fs from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import { createApp } from './app';
import { connectDatabase } from './config/database';
import { env } from './config/env';

async function bootstrap(): Promise<void> {
  await fs.mkdir(env.materialStorageDir, { recursive: true });
  await fs.access(env.materialStorageDir, fsConstants.W_OK);
  await connectDatabase();

  const { runSubscriptionNotificationSweep } = await import(
    './services/notifications/subscriptionSweep'
  );
  if (!env.isTest) {
    const hour = 60 * 60 * 1000;
    setInterval(() => {
      void runSubscriptionNotificationSweep().catch((error) => {
        console.error('Subscription notification sweep failed', error);
      });
    }, hour);
  }

  const app = createApp();

  app.listen(env.port, () => {
    console.log(`DASI LMS API listening on http://localhost:${env.port}`);
    console.log(`Environment: ${env.nodeEnv}`);
  });
}

bootstrap().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
