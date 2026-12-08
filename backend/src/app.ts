import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import routes from './routes';
import { notFound } from './middleware/notFound';
import { errorHandler } from './middleware/errorHandler';

/** JSON APIs only. PDF uploads use Multer (15 MB) and are not parsed as JSON. */
export const JSON_BODY_LIMIT = '1mb';

/**
 * Express application factory.
 * Separated from server.ts so the app can be imported in tests without binding a port.
 */
export function createApp() {
  const app = express();

  app.set('trust proxy', env.trustProxy);

  app.use(
    helmet({
      // The student and Super Admin apps are separate Render origins. same-origin CORP
      // blocks those browsers from reading /api/courses even when CORS allows them.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser clients (no Origin) and configured app origins
        if (!origin || env.corsOrigin.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
    }),
  );
  if (!env.isTest) {
    app.use(morgan(env.isDev ? 'dev' : 'combined'));
  }
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.use('/api', routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
