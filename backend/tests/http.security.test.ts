import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import { createApp } from '../src/app';
import { errorHandler } from '../src/middleware/errorHandler';
import { rateLimit } from '../src/middleware/rateLimit';

describe('HTTP limits', () => {
  it('rejects JSON bodies larger than 1 MB', async () => {
    const app = createApp();
    const oversized = `{"fullName":"${'x'.repeat(1024 * 1024)}"}`;
    const res = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send(oversized);
    expect(res.status).toBe(413);
    expect(res.body.success).toBe(false);
    expect(String(res.body.message)).toMatch(/1 MB/i);
  });

  it('rate-limits repeated public payment attempts from one IP', async () => {
    const limiter = rateLimit({
      windowMs: 60_000,
      max: 2,
      keyPrefix: 'test-payments-public',
      skipWhenTest: false,
    });
    const app = express();
    app.use(express.json());
    app.post('/pay', limiter, (_req, res) => {
      res.status(200).json({ success: true, message: 'accepted' });
    });
    app.use(errorHandler);

    expect((await request(app).post('/pay').send({})).status).toBe(200);
    expect((await request(app).post('/pay').send({})).status).toBe(200);
    const blocked = await request(app).post('/pay').send({});
    expect(blocked.status).toBe(429);
    expect(blocked.body.message).toBe('Too many attempts. Please try again later.');
  });
});
