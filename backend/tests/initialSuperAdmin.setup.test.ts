import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import type { Express } from 'express';
import os from 'node:os';
import path from 'node:path';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { createApp } from '../src/app';
import { createUser, accessTokenFor } from './helpers';
import { User } from '../src/models/User';
import { InitialSuperAdminSetup } from '../src/models/InitialSuperAdminSetup';
import { issueInitialSuperAdminSetupToken } from '../src/services/auth/initialSuperAdminSetup';
import { hashToken } from '../src/utils/tokens';
import {
  assertLegacyCredentialBootstrapDisabled,
  buildInitialSetupUrl,
  resolveSuperAdminSetupOrigin,
} from '../src/services/auth/superAdminSetupOrigin';

describe('Initial Super Admin setup', () => {
  let mongo: MongoMemoryServer;
  let app: Express;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create({
      instance: { launchTimeout: 120000 },
      binary: { downloadDir: path.join(os.homedir(), '.cache', 'mongodb-binaries') },
    });
    await connectDatabase(mongo.getUri());
    app = createApp();
  }, 180000);

  beforeEach(async () => {
    const collections = mongoose.connection.collections;
    for (const key of Object.keys(collections)) {
      await collections[key].deleteMany({});
    }
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongo) await mongo.stop();
  });

  it('creates the first Super Admin with a one-time hashed token chosen by the owner', async () => {
    const { rawToken } = await issueInitialSuperAdminSetupToken();
    const stored = await InitialSuperAdminSetup.findOne({}).select('+tokenHash');
    expect(stored?.tokenHash).toBe(hashToken(rawToken));
    expect(stored?.tokenHash).not.toBe(rawToken);

    const preview = await request(app).post('/api/auth/initial-super-admin/preview').send({ token: rawToken });
    expect(preview.status).toBe(200);
    expect(preview.body.data).toEqual({ validToken: true });
    expect(preview.body.data.available).toBeUndefined();
    expect(preview.body.data.reason).toBeUndefined();

    const created = await request(app).post('/api/auth/initial-super-admin').send({
      token: rawToken,
      fullName: 'Institution Owner',
      email: 'owner@institute.test',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    });
    expect(created.status).toBe(201);
    expect(created.body.data.administrator.email).toBe('owner@institute.test');
    expect(created.body.data.administrator.role).toBe('super_admin');
    expect(created.body.data.administrator.password).toBeUndefined();

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'owner@institute.test',
      password: 'OwnerPass123',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.role).toBe('super_admin');

    const replay = await request(app).post('/api/auth/initial-super-admin').send({
      token: rawToken,
      fullName: 'Second Owner',
      email: 'second@institute.test',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    });
    expect(replay.status).toBe(410);

    const closedPreview = await request(app)
      .post('/api/auth/initial-super-admin/preview')
      .send({ token: rawToken });
    expect(closedPreview.body.data).toEqual({ validToken: false });
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(1);
  });

  it('does not disclose setup availability on GET /initial-super-admin', async () => {
    const res = await request(app).get('/api/auth/initial-super-admin');
    expect(res.status).toBe(404);
  });

  it('reports public first-registration availability as only { open }', async () => {
    const openRes = await request(app).get('/api/auth/initial-super-admin/availability');
    expect(openRes.status).toBe(200);
    expect(openRes.body.data).toEqual({ open: true });
    expect(JSON.stringify(openRes.body.data)).not.toMatch(/@/);
    expect(openRes.body.data.administrators).toBeUndefined();
    expect(openRes.body.data.email).toBeUndefined();

    await createUser({
      email: 'existing-owner@institute.test',
      password: 'Password123!',
      role: 'super_admin',
    });

    const closedRes = await request(app).get('/api/auth/initial-super-admin/availability');
    expect(closedRes.status).toBe(200);
    expect(closedRes.body.data).toEqual({ open: false });
    expect(Object.keys(closedRes.body.data)).toEqual(['open']);
    expect(JSON.stringify(closedRes.body)).not.toContain('existing-owner');
  });

  it('lets the owner create the first Super Admin without a setup token', async () => {
    const created = await request(app).post('/api/auth/initial-super-admin').send({
      fullName: 'Institution Owner',
      email: 'owner-public@institute.test',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    });
    expect(created.status).toBe(201);
    expect(created.body.data.administrator.role).toBe('super_admin');
    expect(created.body.data.administrator.password).toBeUndefined();
    expect(created.body.data.administrator.passwordHash).toBeUndefined();
    expect(created.headers['set-cookie']).toBeUndefined();

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'owner-public@institute.test',
      password: 'OwnerPass123',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.role).toBe('super_admin');
    expect(loginRes.body.data.accessToken).toBeTruthy();

    const closed = await request(app).get('/api/auth/initial-super-admin/availability');
    expect(closed.body.data).toEqual({ open: false });

    const replay = await request(app).post('/api/auth/initial-super-admin').send({
      fullName: 'Second Owner',
      email: 'second-public@institute.test',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    });
    expect(replay.status).toBe(410);
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(1);
  });

  it('does not overwrite an existing Super Admin via public first registration', async () => {
    const existing = await createUser({
      email: 'keep-owner@institute.test',
      password: 'Password123!',
      role: 'super_admin',
    });
    const res = await request(app).post('/api/auth/initial-super-admin').send({
      fullName: 'Intruder',
      email: 'intruder-public@institute.test',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    });
    expect(res.status).toBe(410);
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(1);
    const stored = await User.findById(existing._id);
    expect(stored?.email).toBe('keep-owner@institute.test');
    expect(stored?.role).toBe('super_admin');
  });

  it('allows only one Super Admin when two public registrations run at the same time', async () => {
    const payload = {
      fullName: 'Institution Owner',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    };
    const [first, second] = await Promise.all([
      request(app).post('/api/auth/initial-super-admin').send({ ...payload, email: 'public-a@institute.test' }),
      request(app).post('/api/auth/initial-super-admin').send({ ...payload, email: 'public-b@institute.test' }),
    ]);
    const created = [first, second].filter((row) => row.status === 201);
    expect(created).toHaveLength(1);
    expect([first.status, second.status].sort()).toEqual(expect.arrayContaining([201]));
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(1);
  });

  it('rejects a role field on public first Super Admin registration', async () => {
    const res = await request(app).post('/api/auth/initial-super-admin').send({
      fullName: 'Institution Owner',
      email: 'role-inject@institute.test',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
      role: 'super_admin',
    });
    expect(res.status).toBe(403);
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(0);
  });

  it('rejects an expired setup token', async () => {
    const { rawToken } = await issueInitialSuperAdminSetupToken();
    await InitialSuperAdminSetup.updateOne({}, { $set: { expiresAt: new Date(Date.now() - 60_000) } });
    const res = await request(app).post('/api/auth/initial-super-admin').send({
      token: rawToken,
      fullName: 'Institution Owner',
      email: 'expired-owner@institute.test',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    });
    expect(res.status).toBe(400);
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(0);
  });

  it('rejects a second initial setup while a Super Admin exists even with a fresh token', async () => {
    await createUser({
      email: 'existing-owner@institute.test',
      password: 'Password123!',
      role: 'super_admin',
    });
    await expect(issueInitialSuperAdminSetupToken()).rejects.toMatchObject({ statusCode: 409 });
    const res = await request(app).post('/api/auth/initial-super-admin').send({
      token: 'not-a-real-token-value-32chars-min',
      fullName: 'Intruder',
      email: 'intruder@institute.test',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    });
    expect(res.status).toBe(410);
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(1);
  });

  it('keeps the setup token usable after an email conflict', async () => {
    await createUser({
      email: 'taken@institute.test',
      password: 'Password123!',
      role: 'student',
    });
    const { rawToken } = await issueInitialSuperAdminSetupToken();
    const conflict = await request(app).post('/api/auth/initial-super-admin').send({
      token: rawToken,
      fullName: 'Institution Owner',
      email: 'taken@institute.test',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    });
    expect(conflict.status).toBe(409);
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(0);

    const created = await request(app).post('/api/auth/initial-super-admin').send({
      token: rawToken,
      fullName: 'Institution Owner',
      email: 'owner@institute.test',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    });
    expect(created.status).toBe(201);
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(1);
  });

  it('releases the token if account creation fails so setup can be retried', async () => {
    const { rawToken } = await issueInitialSuperAdminSetupToken();
    const spy = vi.spyOn(User, 'create').mockRejectedValueOnce(new Error('simulated database failure'));
    const failed = await request(app).post('/api/auth/initial-super-admin').send({
      token: rawToken,
      fullName: 'Institution Owner',
      email: 'retry-owner@institute.test',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    });
    expect(failed.status).toBe(500);
    spy.mockRestore();
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(0);

    const retry = await request(app).post('/api/auth/initial-super-admin').send({
      token: rawToken,
      fullName: 'Institution Owner',
      email: 'retry-owner@institute.test',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    });
    expect(retry.status).toBe(201);
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(1);
  });

  it('allows only one Super Admin when two setup requests run at the same time', async () => {
    const { rawToken } = await issueInitialSuperAdminSetupToken();
    const payload = {
      token: rawToken,
      fullName: 'Institution Owner',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    };
    const [first, second] = await Promise.all([
      request(app).post('/api/auth/initial-super-admin').send({ ...payload, email: 'race-a@institute.test' }),
      request(app).post('/api/auth/initial-super-admin').send({ ...payload, email: 'race-b@institute.test' }),
    ]);
    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([201, 400]);
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(1);
  });

  it('still accepts the private setup token after public registration is available', async () => {
    const { rawToken } = await issueInitialSuperAdminSetupToken();
    const created = await request(app).post('/api/auth/initial-super-admin').send({
      token: rawToken,
      fullName: 'Token Owner',
      email: 'token-owner@institute.test',
      password: 'OwnerPass123',
      passwordConfirm: 'OwnerPass123',
    });
    expect(created.status).toBe(201);
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(1);
  });

  it('does not allow students to use the setup route to become Super Admin', async () => {
    const student = await createUser({
      email: 'student-setup@institute.test',
      password: 'Password123!',
      role: 'student',
    });
    const res = await request(app)
      .post('/api/auth/initial-super-admin')
      .set('Authorization', `Bearer ${accessTokenFor(student._id.toString(), 'student')}`)
      .send({
        token: 'not-a-real-token-value-32chars-min',
        fullName: 'Student',
        email: 'student-admin@institute.test',
        password: 'OwnerPass123',
        passwordConfirm: 'OwnerPass123',
      });
    expect(res.status).toBe(400);
    expect(await User.countDocuments({ role: 'super_admin' })).toBe(0);
    expect(await User.findById(student._id).then((row) => row?.role)).toBe('student');
  });

  it('disables legacy credential bootstrap and requires a production Super Admin HTTPS origin', () => {
    expect(() => assertLegacyCredentialBootstrapDisabled()).toThrow(/Legacy credential bootstrap is disabled/);
    expect(
      resolveSuperAdminSetupOrigin({ nodeEnv: 'development' }),
    ).toBe('http://localhost:5175');
    expect(() => resolveSuperAdminSetupOrigin({ nodeEnv: 'production' })).toThrow(/required/);
    expect(() =>
      resolveSuperAdminSetupOrigin({ nodeEnv: 'production', origin: 'http://admin.example.com' }),
    ).toThrow(/HTTPS/);
    expect(() =>
      resolveSuperAdminSetupOrigin({ nodeEnv: 'production', origin: 'https://localhost:5175' }),
    ).toThrow(/localhost/);
    expect(
      resolveSuperAdminSetupOrigin({ nodeEnv: 'production', origin: 'https://admin.example.com/' }),
    ).toBe('https://admin.example.com');
    expect(buildInitialSetupUrl('https://admin.example.com', 'secret-token')).toBe(
      'https://admin.example.com/auth/setup#token=secret-token',
    );
  });
});
