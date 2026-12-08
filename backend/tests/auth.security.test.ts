import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { securityProblems } from '../src/config/env';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import type { Express } from 'express';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { accessTokenFor, createUser, login } from './helpers';
import { RefreshToken } from '../src/models/RefreshToken';
import os from 'node:os';
import path from 'node:path';

describe('Authentication and Super Admin authorization', () => {
  let mongo: MongoMemoryServer;
  let app: Express;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create({
      instance: {
        launchTimeout: 120000,
      },
      binary: {
        downloadDir: path.join(os.homedir(), '.cache', 'mongodb-binaries'),
      },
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
    if (mongo) {
      await mongo.stop();
    }
  });

  it('1. missing token returns 401 on Super Admin API', async () => {
    const res = await request(app).get('/api/super-admin/dashboard');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('2. invalid token returns 401', async () => {
    const res = await request(app)
      .get('/api/super-admin/dashboard')
      .set('Authorization', 'Bearer not.a.valid.token');
    expect(res.status).toBe(401);
  });

  it('3. expired token returns 401', async () => {
    const user = await createUser({
      email: 'expired@example.com',
      password: 'Password123!',
      role: 'super_admin',
    });

    const expired = jwt.sign(
      {
        sub: user._id.toString(),
        role: 'super_admin',
        type: 'access',
        exp: Math.floor(Date.now() / 1000) - 60,
      },
      env.jwtAccessSecret,
    );

    const res = await request(app)
      .get('/api/super-admin/dashboard')
      .set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });

  it('4. valid Super Admin token can access Super Admin API', async () => {
    const user = await createUser({
      email: 'super@example.com',
      password: 'Password123!',
      role: 'super_admin',
    });
    const token = accessTokenFor(user._id.toString(), 'super_admin');

    const res = await request(app)
      .get('/api/super-admin/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.stats).toBeDefined();
    expect(res.body.data.stats.superAdmins).toBeGreaterThanOrEqual(1);
  });

  it('5. Teacher token receives 403 on Super Admin API (management is Super Admin only)', async () => {
    const user = await createUser({
      email: 'teacher@example.com',
      password: 'Password123!',
      role: 'teacher',
    });
    const token = accessTokenFor(user._id.toString(), 'teacher');

    const res = await request(app)
      .get('/api/super-admin/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('7. Student token receives 403 on Super Admin API', async () => {
    const user = await createUser({
      email: 'student@example.com',
      password: 'Password123!',
      role: 'student',
    });
    const token = accessTokenFor(user._id.toString(), 'student');

    const res = await request(app)
      .get('/api/super-admin/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('8. suspended accounts cannot authenticate or access protected APIs', async () => {
    const user = await createUser({
      email: 'suspended@example.com',
      password: 'Password123!',
      role: 'student',
      status: 'suspended',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'suspended@example.com',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(403);

    const forged = accessTokenFor(user._id.toString(), 'student');
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${forged}`);
    expect(meRes.status).toBe(403);
  });

  it('lets Super Admin invite another Super Admin and refuses students', async () => {
    const admin = await createUser({
      email: 'owner-invite@dasi.test',
      password: 'Password123!',
      role: 'super_admin',
    });
    const student = await createUser({
      email: 'cannot-invite@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const forbidden = await request(app)
      .post('/api/super-admin/administrators')
      .set('Authorization', `Bearer ${accessTokenFor(student._id.toString(), 'student')}`)
      .send({
        fullName: 'Second Owner',
        email: 'second.owner@dasi.test',
        password: 'Password123!',
        confirm: true,
      });
    expect(forbidden.status).toBe(403);

    const invited = await request(app)
      .post('/api/super-admin/administrators')
      .set('Authorization', `Bearer ${accessTokenFor(admin._id.toString(), 'super_admin')}`)
      .send({
        fullName: 'Second Owner',
        email: 'second.owner@dasi.test',
        password: 'Password123!',
        confirm: true,
      });
    expect(invited.status).toBe(201);
    expect(invited.body.data.administrator.role).toBe('super_admin');
    expect(invited.body.data.administrator.password).toBeUndefined();

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'second.owner@dasi.test',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.role).toBe('super_admin');
  });

  it('9. public users cannot register as Super Admin', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Attacker',
      email: 'attacker-sa@example.com',
      password: 'Password123!',
      role: 'super_admin',
    });
    expect(res.status).toBe(403);

    const created = await mongoose.connection.collection('users').findOne({
      email: 'attacker-sa@example.com',
    });
    expect(created).toBeNull();
  });

  it('10. public users cannot escalate via role field (legacy admin or super_admin)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Attacker Admin',
      email: 'attacker-admin@example.com',
      password: 'Password123!',
      role: 'admin',
    });
    expect(res.status).toBe(403);

    const created = await mongoose.connection.collection('users').findOne({
      email: 'attacker-admin@example.com',
    });
    expect(created).toBeNull();
  });

  it('student registration forces student role and returns access token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Fatuma Ali',
      email: 'fatuma@example.com',
      phoneNumber: '0710000001',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('student');
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.headers['set-cookie']).toBeTruthy();
  });

  it('logout revokes refresh token behavior', async () => {
    await createUser({
      email: 'logout@example.com',
      password: 'Password123!',
      role: 'student',
    });

    const { accessToken, cookies } = await login(app, 'logout@example.com', 'Password123!');
    expect(cookies.length).toBeGreaterThan(0);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookies)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(logoutRes.status).toBe(200);

    const refreshRes = await request(app).post('/api/auth/refresh').set('Cookie', cookies);
    expect(refreshRes.status).toBe(401);

    const active = await RefreshToken.countDocuments({ revokedAt: { $exists: false } });
    expect(active).toBe(0);
  });

  it('refresh rotates tokens for an active session', async () => {
    await createUser({
      email: 'refresh@example.com',
      password: 'Password123!',
      role: 'teacher',
    });

    const { cookies } = await login(app, 'refresh@example.com', 'Password123!');
    const refreshRes = await request(app).post('/api/auth/refresh').set('Cookie', cookies);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();
    expect(refreshRes.headers['set-cookie']).toBeTruthy();
  });

  it('refreshes only active student and Super Admin sessions', async () => {
    await createUser({
      email: 'active-student@example.com',
      password: 'Password123!',
      role: 'student',
    });
    const student = await login(app, 'active-student@example.com', 'Password123!');
    const studentRefresh = await request(app).post('/api/auth/refresh').set('Cookie', student.cookies);
    expect(studentRefresh.status).toBe(200);

    await createUser({
      email: 'active-sa@example.com',
      password: 'Password123!',
      role: 'super_admin',
    });
    const admin = await login(app, 'active-sa@example.com', 'Password123!');
    const adminRefresh = await request(app).post('/api/auth/refresh').set('Cookie', admin.cookies);
    expect(adminRefresh.status).toBe(200);
    expect(adminRefresh.body.data.user.role).toBe('super_admin');
  });

  it('does not refresh pending or rejected teacher sessions', async () => {
    const pendingUser = await createUser({
      email: 'pending-refresh@example.com',
      password: 'Password123!',
      role: 'teacher',
    });
    const pendingLogin = await login(app, 'pending-refresh@example.com', 'Password123!');
    await mongoose.connection.collection('users').updateOne(
      { _id: pendingUser._id },
      { $set: { status: 'pending' } },
    );
    const pendingRefresh = await request(app).post('/api/auth/refresh').set('Cookie', pendingLogin.cookies);
    expect(pendingRefresh.status).toBe(403);
    expect(await RefreshToken.countDocuments({ user: pendingUser._id, revokedAt: { $exists: false } })).toBe(0);

    const rejectedUser = await createUser({
      email: 'rejected-refresh@example.com',
      password: 'Password123!',
      role: 'teacher',
    });
    const rejectedLogin = await login(app, 'rejected-refresh@example.com', 'Password123!');
    await mongoose.connection.collection('users').updateOne(
      { _id: rejectedUser._id },
      { $set: { status: 'rejected' } },
    );
    const rejectedRefresh = await request(app).post('/api/auth/refresh').set('Cookie', rejectedLogin.cookies);
    expect(rejectedRefresh.status).toBe(403);
    expect(await RefreshToken.countDocuments({ user: rejectedUser._id, revokedAt: { $exists: false } })).toBe(0);
  });

  it('does not refresh a suspended account', async () => {
    const suspended = await createUser({
      email: 'suspended-refresh@example.com',
      password: 'Password123!',
      role: 'student',
    });
    const session = await login(app, 'suspended-refresh@example.com', 'Password123!');
    await mongoose.connection.collection('users').updateOne(
      { _id: suspended._id },
      { $set: { status: 'suspended' } },
    );
    const refreshRes = await request(app).post('/api/auth/refresh').set('Cookie', session.cookies);
    expect(refreshRes.status).toBe(403);
    expect(await RefreshToken.countDocuments({ user: suspended._id, revokedAt: { $exists: false } })).toBe(0);
  });

  it('authorization uses database role, not token role claim', async () => {
    const student = await createUser({
      email: 'claim@example.com',
      password: 'Password123!',
      role: 'student',
    });

    const forged = jwt.sign(
      { sub: student._id.toString(), role: 'super_admin', type: 'access' },
      env.jwtAccessSecret,
      { expiresIn: '15m' },
    );

    const res = await request(app)
      .get('/api/super-admin/dashboard')
      .set('Authorization', `Bearer ${forged}`);

    expect(res.status).toBe(403);
  });

  it('rejects duplicate student registration emails', async () => {
    const first = await request(app).post('/api/auth/register').send({
      fullName: 'First Student',
      email: 'dup@example.com',
      phoneNumber: '0710000002',
      password: 'Password123!',
    });
    expect(first.status).toBe(201);

    const second = await request(app).post('/api/auth/register').send({
      fullName: 'Second Student',
      email: 'dup@example.com',
      phoneNumber: '0710000003',
      password: 'Password123!',
    });
    expect(second.status).toBe(409);
  });

  it('forgot and reset password workflow updates credentials', async () => {
    await createUser({
      email: 'resetme@example.com',
      password: 'Password123!',
      role: 'student',
    });

    const forgot = await request(app).post('/api/auth/forgot-password').send({
      email: 'resetme@example.com',
    });
    expect(forgot.status).toBe(200);
    expect(forgot.body.data.resetToken).toBeTruthy();

    const reset = await request(app).post('/api/auth/reset-password').send({
      token: forgot.body.data.resetToken,
      password: 'NewPassword123!',
    });
    expect(reset.status).toBe(200);

    const oldLogin = await request(app).post('/api/auth/login').send({
      email: 'resetme@example.com',
      password: 'Password123!',
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/auth/login').send({
      email: 'resetme@example.com',
      password: 'NewPassword123!',
    });
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.data.user.role).toBe('student');
  });

  it('keeps a teacher pending until Super Admin approval', async () => {
    const applied = await request(app).post('/api/auth/register-teacher').send({
      fullName: 'Amina Teacher',
      email: 'amina.teacher@dasi.test',
      phoneNumber: '0710000101',
      password: 'Password123!',
      passwordConfirm: 'Password123!',
      qualifications: 'BSc Statistics',
      teachingExperience: 'Three years teaching SPSS',
      specialization: 'SPSS and Excel',
    });
    expect(applied.status).toBe(201);
    expect(applied.body.data.application.status).toBe('pending');
    expect(applied.body.data.accessToken).toBeUndefined();

    const pendingLogin = await request(app).post('/api/auth/login').send({
      email: 'amina.teacher@dasi.test',
      password: 'Password123!',
    });
    expect(pendingLogin.status).toBe(403);

    const student = await createUser({
      email: 'not-admin@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const forbidden = await request(app)
      .post(`/api/super-admin/teachers/${applied.body.data.application.id}/approve`)
      .set('Authorization', `Bearer ${accessTokenFor(student._id.toString(), 'student')}`)
      .send({ confirm: true });
    expect(forbidden.status).toBe(403);

    const admin = await createUser({
      email: 'approver@dasi.test',
      password: 'Password123!',
      role: 'super_admin',
    });
    const approved = await request(app)
      .post(`/api/super-admin/teachers/${applied.body.data.application.id}/approve`)
      .set('Authorization', `Bearer ${accessTokenFor(admin._id.toString(), 'super_admin')}`)
      .send({ confirm: true });
    expect(approved.status).toBe(200);

    const teacherLogin = await request(app).post('/api/auth/login').send({
      email: 'amina.teacher@dasi.test',
      password: 'Password123!',
    });
    expect(teacherLogin.status).toBe(200);
    expect(teacherLogin.body.data.user.role).toBe('teacher');
  });

  it('rejects a teacher application and blocks teacher login', async () => {
    const applied = await request(app).post('/api/auth/register-teacher').send({
      fullName: 'Rejected Teacher',
      email: 'rejected.teacher@dasi.test',
      phoneNumber: '0710000102',
      password: 'Password123!',
      passwordConfirm: 'Password123!',
      qualifications: 'Diploma',
      teachingExperience: 'One year',
      specialization: 'Excel',
    });
    const admin = await createUser({
      email: 'rejector@dasi.test',
      password: 'Password123!',
      role: 'super_admin',
    });
    const rejected = await request(app)
      .post(`/api/super-admin/teachers/${applied.body.data.application.id}/reject`)
      .set('Authorization', `Bearer ${accessTokenFor(admin._id.toString(), 'super_admin')}`)
      .send({ confirm: true, reason: 'Qualifications need review' });
    expect(rejected.status).toBe(200);
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'rejected.teacher@dasi.test',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(403);
  });

  it('refuses a live database outside production and keeps test mode off for it', () => {
    const problems = securityProblems({
      nodeEnv: 'development',
      mongodbUri: 'mongodb+srv://example.mongodb.net/dasi_lms',
      jwtAccessSecret: 'a'.repeat(40),
      jwtRefreshSecret: 'b'.repeat(40),
      cookieSecure: false,
      corsOrigin: 'http://localhost:5173',
    });
    expect(problems.some((problem) => /live institution database/i.test(problem))).toBe(true);
    expect(env.mpesa.testMode).toBe(true);
    expect(env.liveDatabase).toBe(false);
  });
});
