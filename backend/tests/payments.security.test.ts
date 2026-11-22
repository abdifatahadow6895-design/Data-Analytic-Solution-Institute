import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import type { Express } from 'express';
import os from 'node:os';
import path from 'node:path';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { createApp } from '../src/app';
import { accessTokenFor, createUser } from './helpers';
import { Course } from '../src/models/Course';
import { Payment } from '../src/models/Payment';
import { Subscription } from '../src/models/Subscription';
import { Enrollment } from '../src/models/Enrollment';

describe('Course payments and subscription access', () => {
  let mongo: MongoMemoryServer;
  let app: Express;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create({
      instance: { launchTimeout: 120000 },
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
    if (mongo) await mongo.stop();
  });

  async function seedCourse() {
    return Course.create({
      title: 'Data Analytics Fundamentals',
      slug: 'data-analytics-fundamentals',
      description: 'Core analytics programme',
      contentOverview: 'Spreadsheets and KPIs',
      duration: '8 weeks',
      level: 'Beginner',
      learningOutcomes: ['Clean data'],
      topics: ['Excel'],
      monthlyPriceKes: 3500,
      currency: 'KES',
      status: 'published',
    });
  }

  it('lists published courses publicly', async () => {
    await seedCourse();
    const res = await request(app).get('/api/courses');
    expect(res.status).toBe(200);
    expect(res.body.data.courses.length).toBeGreaterThanOrEqual(1);
  });

  it('rejects unpaid lesson access via API', async () => {
    const student = await createUser({
      email: 'pay-student@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const course = await seedCourse();
    const token = accessTokenFor(student._id.toString(), 'student');

    const res = await request(app)
      .get(`/api/courses/id/${course._id.toString()}/lessons`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('initiates pending payment without activating subscription', async () => {
    const student = await createUser({
      email: 'init-student@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const course = await seedCourse();
    const token = accessTokenFor(student._id.toString(), 'student');

    const res = await request(app)
      .post('/api/payments/student/initiate')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: course._id.toString(), phoneNumber: '0712345678' });

    expect(res.status).toBe(201);
    expect(res.body.data.payment.status).toBe('pending');
    expect(res.body.data.payment.amount).toBe(3500);
    expect(res.body.data.mpesa.testMode).toBe(true);

    const lessons = await request(app)
      .get(`/api/courses/id/${course._id.toString()}/lessons`)
      .set('Authorization', `Bearer ${token}`);
    expect(lessons.status).toBe(403);
  });

  it('does not unlock course on failed payment', async () => {
    const student = await createUser({
      email: 'fail-student@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const course = await seedCourse();
    const token = accessTokenFor(student._id.toString(), 'student');

    const init = await request(app)
      .post('/api/payments/student/initiate')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: course._id.toString(), phoneNumber: '254712345678' });

    const fail = await request(app)
      .post('/api/payments/student/test-fail')
      .set('Authorization', `Bearer ${token}`)
      .send({ paymentId: init.body.data.payment.id });

    expect(fail.status).toBe(200);

    const lessons = await request(app)
      .get(`/api/courses/id/${course._id.toString()}/lessons`)
      .set('Authorization', `Bearer ${token}`);
    expect(lessons.status).toBe(403);

    const payment = await Payment.findById(init.body.data.payment.id);
    expect(payment?.status).toBe('failed');
  });

  it('activates subscription only after verified success and unlocks lessons', async () => {
    const student = await createUser({
      email: 'ok-student@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const course = await seedCourse();
    const token = accessTokenFor(student._id.toString(), 'student');

    const init = await request(app)
      .post('/api/payments/student/initiate')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: course._id.toString(), phoneNumber: '0712345678' });

    const complete = await request(app)
      .post('/api/payments/student/test-complete')
      .set('Authorization', `Bearer ${token}`)
      .send({ paymentId: init.body.data.payment.id });

    expect(complete.status).toBe(200);
    expect(complete.body.data.payment.status).toBe('success');

    const sub = await Subscription.findOne({
      student: student._id,
      course: course._id,
      status: 'active',
    });
    expect(sub).toBeTruthy();
    expect(await Enrollment.findOne({ student: student._id, course: course._id })).toBeTruthy();

    const lessons = await request(app)
      .get(`/api/courses/id/${course._id.toString()}/lessons`)
      .set('Authorization', `Bearer ${token}`);
    expect(lessons.status).toBe(200);
  });

  it('blocks another student from accessing paid lessons by course id', async () => {
    const owner = await createUser({
      email: 'owner@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const other = await createUser({
      email: 'other@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const course = await seedCourse();
    const ownerToken = accessTokenFor(owner._id.toString(), 'student');

    const init = await request(app)
      .post('/api/payments/student/initiate')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ courseId: course._id.toString(), phoneNumber: '0712345678' });
    await request(app)
      .post('/api/payments/student/test-complete')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ paymentId: init.body.data.payment.id });

    const otherToken = accessTokenFor(other._id.toString(), 'student');
    const res = await request(app)
      .get(`/api/courses/id/${course._id.toString()}/lessons`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(res.status).toBe(403);
  });

  it('blocks access after subscription expiry', async () => {
    const student = await createUser({
      email: 'expired@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const course = await seedCourse();
    await Enrollment.create({
      student: student._id,
      course: course._id,
      status: 'active',
    });
    await Subscription.create({
      student: student._id,
      course: course._id,
      status: 'active',
      startsAt: new Date(Date.now() - 40 * 86400000),
      expiresAt: new Date(Date.now() - 86400000),
    });

    const token = accessTokenFor(student._id.toString(), 'student');
    const res = await request(app)
      .get(`/api/courses/id/${course._id.toString()}/lessons`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('renews active subscription after verified payment', async () => {
    const student = await createUser({
      email: 'renew@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const course = await seedCourse();
    const token = accessTokenFor(student._id.toString(), 'student');

    const first = await request(app)
      .post('/api/payments/student/initiate')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: course._id.toString(), phoneNumber: '0712345678' });
    await request(app)
      .post('/api/payments/student/test-complete')
      .set('Authorization', `Bearer ${token}`)
      .send({ paymentId: first.body.data.payment.id });

    const before = await Subscription.findOne({ student: student._id, course: course._id });
    const beforeExpiry = before!.expiresAt.getTime();

    const second = await request(app)
      .post('/api/payments/student/initiate')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: course._id.toString(), phoneNumber: '0712345678' });
    await request(app)
      .post('/api/payments/student/test-complete')
      .set('Authorization', `Bearer ${token}`)
      .send({ paymentId: second.body.data.payment.id });

    const after = await Subscription.findOne({ student: student._id, course: course._id });
    expect(after!.expiresAt.getTime()).toBeGreaterThan(beforeExpiry);
  });

  it('rejects frontend-supplied payment amount by using course price from database', async () => {
    const student = await createUser({
      email: 'amount@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const course = await seedCourse();
    const token = accessTokenFor(student._id.toString(), 'student');

    const res = await request(app)
      .post('/api/payments/student/initiate')
      .set('Authorization', `Bearer ${token}`)
      .send({
        courseId: course._id.toString(),
        phoneNumber: '0712345678',
        amount: 1,
      });

    // Strict schema rejects browser-supplied amount; price always comes from DB when accepted
    expect(res.status).toBe(400);
  });

  it('register-and-pay creates pending manual payment without unlocking lessons', async () => {
    const course = await seedCourse();

    const res = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'New Learner',
      email: 'new-learner@dasi.test',
      phoneNumber: '0715238001',
      password: 'Password123!',
      courseId: course._id.toString(),
      paymentMethod: 'mpesa',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.payment.status).toBe('pending');
    expect(res.body.data.payment.mode).toBe('manual');
    expect(res.body.data.payment.amount).toBe(3500);
    expect(res.body.data.accountCreated).toBe(true);

    const login = await request(app).post('/api/auth/login').send({
      email: 'new-learner@dasi.test',
      password: 'Password123!',
    });
    expect(login.status).toBe(200);
    const token = login.body.data.accessToken as string;

    const lessons = await request(app)
      .get(`/api/courses/id/${course._id.toString()}/lessons`)
      .set('Authorization', `Bearer ${token}`);
    expect(lessons.status).toBe(403);
  });

  it('manual verify after transaction reference unlocks course; reject keeps locked', async () => {
    const course = await seedCourse();
    const admin = await createUser({
      email: 'sa-pay@dasi.test',
      password: 'Password123!',
      role: 'super_admin',
    });
    const adminToken = accessTokenFor(admin._id.toString(), 'super_admin');

    const register = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Manual Pay Student',
      email: 'manual-pay@dasi.test',
      phoneNumber: '0715238002',
      password: 'Password123!',
      courseId: course._id.toString(),
      paymentMethod: 'mpesa',
    });
    const paymentId = register.body.data.payment.id as string;

    const prematureVerify = await request(app)
      .post(`/api/payments/manage/${paymentId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(prematureVerify.status).toBe(400);

    const submitRef = await request(app).post('/api/payments/submit-reference').send({
      paymentId,
      transactionReference: 'QH7X2TEST01',
      email: 'manual-pay@dasi.test',
      phoneNumber: '0715238002',
    });
    expect(submitRef.status).toBe(200);
    expect(submitRef.body.data.payment.status).toBe('pending');

    const verify = await request(app)
      .post(`/api/payments/manage/${paymentId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ note: 'Seen on M-Pesa' });
    expect(verify.status).toBe(200);

    const studentToken = accessTokenFor(
      register.body.data.student.id as string,
      'student',
    );
    const lessons = await request(app)
      .get(`/api/courses/id/${course._id.toString()}/lessons`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(lessons.status).toBe(200);

    const otherCourse = await Course.create({
      title: 'Python for Data Analysis',
      slug: 'python-for-data-analysis',
      description: 'Python track',
      contentOverview: 'Pandas',
      duration: '8 weeks',
      level: 'Intermediate',
      learningOutcomes: ['Automate analysis'],
      topics: ['Python'],
      monthlyPriceKes: 3000,
      currency: 'KES',
      status: 'published',
    });
    const otherLessons = await request(app)
      .get(`/api/courses/id/${otherCourse._id.toString()}/lessons`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(otherLessons.status).toBe(403);

    const rejectRegister = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Reject Student',
      email: 'reject-pay@dasi.test',
      phoneNumber: '0715238003',
      password: 'Password123!',
      courseId: otherCourse._id.toString(),
      paymentMethod: 'mpesa',
    });
    const rejectPaymentId = rejectRegister.body.data.payment.id as string;
    await request(app).post('/api/payments/submit-reference').send({
      paymentId: rejectPaymentId,
      transactionReference: 'REJECTREF01',
      email: 'reject-pay@dasi.test',
      phoneNumber: '0715238003',
    });
    const reject = await request(app)
      .post(`/api/payments/manage/${rejectPaymentId}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Reference not found on statement' });
    expect(reject.status).toBe(200);

    const rejectToken = accessTokenFor(
      rejectRegister.body.data.student.id as string,
      'student',
    );
    const locked = await request(app)
      .get(`/api/courses/id/${otherCourse._id.toString()}/lessons`)
      .set('Authorization', `Bearer ${rejectToken}`);
    expect(locked.status).toBe(403);
  });

  it('allows Super Admin to update course pricing from database', async () => {
    const course = await seedCourse();
    const admin = await createUser({
      email: 'price-admin@dasi.test',
      password: 'Password123!',
      role: 'super_admin',
    });
    const token = accessTokenFor(admin._id.toString(), 'super_admin');

    const res = await request(app)
      .patch(`/api/payments/manage/courses/${course._id.toString()}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ monthlyPriceKes: 2200, title: 'Standard Data Analysis' });

    expect(res.status).toBe(200);
    expect(res.body.data.course.monthlyPriceKes).toBe(2200);

    const publicList = await request(app).get('/api/courses');
    const updated = (publicList.body.data.courses as Array<{ id: string; monthlyPriceKes: number }>).find(
      (c) => c.id === course._id.toString(),
    );
    expect(updated?.monthlyPriceKes).toBe(2200);
  });

  it('does not duplicate student when register-and-pay uses existing email with correct password', async () => {
    const course = await seedCourse();
    const existing = await createUser({
      email: 'existing-student@dasi.test',
      password: 'Password123!',
      role: 'student',
      fullName: 'Existing Student',
    });

    const first = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Existing Student',
      email: 'existing-student@dasi.test',
      phoneNumber: '0715238004',
      password: 'Password123!',
      courseId: course._id.toString(),
      paymentMethod: 'mpesa',
    });
    expect(first.status).toBe(201);
    expect(first.body.data.accountCreated).toBe(false);
    expect(first.body.data.student.id).toBe(existing._id.toString());

    const { User } = await import('../src/models/User');
    expect(await User.countDocuments({ email: 'existing-student@dasi.test' })).toBe(1);
  });
});

