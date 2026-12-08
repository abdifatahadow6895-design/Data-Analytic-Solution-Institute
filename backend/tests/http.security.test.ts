import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import { createApp } from '../src/app';
import { errorHandler } from '../src/middleware/errorHandler';
import { clientIp, rateLimit, refreshRateLimit, resetPasswordRateLimit } from '../src/middleware/rateLimit';
import { trustProxySetting, securityProblems } from '../src/config/env';
import { brandedHtml, escapeHtml } from '../src/services/email/emailService';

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

  it('keys rate limits on Express req.ip and ignores extra X-Forwarded-For hops when trust proxy is off', async () => {
    const limiter = rateLimit({
      windowMs: 60_000,
      max: 2,
      keyPrefix: 'test-xff',
      skipWhenTest: false,
    });
    const app = express();
    app.set('trust proxy', false);
    app.use(express.json());
    app.post('/pay', limiter, (req, res) => {
      res.status(200).json({ ip: clientIp(req) });
    });
    app.use(errorHandler);

    expect((await request(app).post('/pay').set('X-Forwarded-For', '1.1.1.1').send({})).status).toBe(200);
    expect((await request(app).post('/pay').set('X-Forwarded-For', '2.2.2.2').send({})).status).toBe(200);
    const blocked = await request(app).post('/pay').set('X-Forwarded-For', '3.3.3.3').send({});
    expect(blocked.status).toBe(429);
  });

  it('exports refresh and reset-password rate limiters', () => {
    expect(typeof refreshRateLimit).toBe('function');
    expect(typeof resetPasswordRateLimit).toBe('function');
  });

  it('HTML-escapes user-controlled email title and body', () => {
    expect(escapeHtml(`<img src=x onerror="alert(1)">`)).toBe(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;',
    );
    const html = brandedHtml('<script>alert(1)</script>', 'Hello <b>student</b>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('Hello &lt;b&gt;student&lt;/b&gt;');
  });

  it('requires TRUST_PROXY=1 in production and rejects extra hops', () => {
    expect(trustProxySetting('1')).toBe(1);
    expect(trustProxySetting('true')).toBe(1);
    expect(trustProxySetting('2')).toBe(false);
    expect(trustProxySetting(undefined)).toBe(false);
    const problems = securityProblems({
      nodeEnv: 'production',
      mongodbUri: 'mongodb+srv://example.mongodb.net/dasi_lms',
      jwtAccessSecret: 'a'.repeat(40),
      jwtRefreshSecret: 'b'.repeat(40),
      cookieSecure: true,
      corsOrigin: 'https://dasi-students-portal.onrender.com,https://dasi-super-admin.onrender.com',
    });
    expect(problems.some((problem) => /TRUST_PROXY must be 1/i.test(problem))).toBe(true);
    const ok = securityProblems({
      nodeEnv: 'production',
      mongodbUri: 'mongodb+srv://example.mongodb.net/dasi_lms',
      jwtAccessSecret: 'a'.repeat(40),
      jwtRefreshSecret: 'b'.repeat(40),
      cookieSecure: true,
      corsOrigin: 'https://dasi-students-portal.onrender.com,https://dasi-super-admin.onrender.com',
      trustProxy: '1',
    });
    expect(ok.some((problem) => /TRUST_PROXY/i.test(problem))).toBe(false);
  });
});
