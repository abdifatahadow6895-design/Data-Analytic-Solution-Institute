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
import { AuditLog } from '../src/models/AuditLog';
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

  async function loginStudent(email: string, password = 'Password123!') {
    const res = await request(app).post('/api/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    return res.body.data.accessToken as string;
  }

  function submitRef(token: string, paymentId: string, transactionReference: string) {
    return request(app)
      .post('/api/payments/submit-reference')
      .set('Authorization', `Bearer ${token}`)
      .send({ paymentId, transactionReference });
  }

  function verifyPayload(transactionReference: string, amountKes = 5000) {
    return {
      confirm: true,
      confirmAccessGrant: true,
      transactionReference,
      amountKes,
      note: 'Seen on M-Pesa',
    };
  }

  async function seedMonthlyCourse() {
    return Course.create({
      title: 'Legacy Monthly Track',
      slug: 'legacy-monthly-track',
      description: 'Monthly billing test course',
      contentOverview: 'Renewals',
      duration: '8 weeks',
      level: 'Beginner',
      learningOutcomes: ['Renew'],
      topics: ['Billing'],
      pricingModel: 'monthly',
      oneTimePriceKes: 0,
      monthlyPriceKes: 3500,
      isOfficialCatalogue: false,
      currency: 'KES',
      status: 'published',
    });
  }

  async function seedCourse() {
    return Course.create({
      title: 'SQL',
      slug: 'sql-test-catalogue',
      description: 'Test SQL course',
      contentOverview: 'Queries',
      duration: 'Self-paced',
      level: 'Beginner',
      learningOutcomes: ['Query data'],
      topics: ['SELECT'],
      pricingModel: 'monthly',
      oneTimePriceKes: 0,
      monthlyPriceKes: 4000,
      isOfficialCatalogue: true,
      currency: 'KES',
      status: 'published',
    });
  }

  it('lists published courses publicly', async () => {
    await seedCourse();
    const res = await request(app).get('/api/courses');
    expect(res.status).toBe(200);
    expect(res.body.data.courses.length).toBeGreaterThanOrEqual(1);
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(res.body.data.courses[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        title: expect.any(String),
        packagePriceKes: 5000,
      }),
    );
  });

  it('GET /api/courses performs no database writes', async () => {
    const { Lesson } = await import('../src/models/Lesson');
    const { InstitutionSettings } = await import('../src/models/InstitutionSettings');
    await seedCourse();
    const snapshot = async () =>
      JSON.stringify({
        courses: await Course.find().sort({ _id: 1 }).lean(),
        lessons: await Lesson.find().sort({ _id: 1 }).lean(),
        settings: await InstitutionSettings.find().sort({ _id: 1 }).lean(),
        payments: await Payment.countDocuments(),
        courseCount: await Course.countDocuments(),
      });
    const before = await snapshot();
    const empty = await request(app).get('/api/courses');
    expect(empty.status).toBe(200);
    expect(await snapshot()).toBe(before);

    await Course.deleteMany({});
    const missing = await request(app).get('/api/courses');
    expect(missing.status).toBe(200);
    expect(missing.body.data.courses).toEqual([]);
    expect(missing.body.data.catalogue.missing).toHaveLength(6);
    expect(await Course.countDocuments()).toBe(0);
    expect(await Lesson.countDocuments()).toBe(0);
  });

  it('lists any published course on the public catalogue, including non-official slugs', async () => {
    await Course.create({
      title: 'Tableau for practitioners',
      slug: 'tableau-practitioners-live',
      description: 'Dashboards',
      contentOverview: 'Tableau',
      duration: 'Monthly',
      level: 'Intermediate',
      learningOutcomes: ['Visualise'],
      topics: ['Tableau'],
      pricingModel: 'one_time',
      monthlyPriceKes: 0,
      oneTimePriceKes: 0,
      isOfficialCatalogue: false,
      currency: 'KES',
      status: 'published',
    });
    const draft = await Course.create({
      title: 'Hidden draft',
      slug: 'hidden-draft',
      description: 'Draft',
      contentOverview: 'Draft',
      duration: 'Monthly',
      level: 'Beginner',
      learningOutcomes: ['Hide'],
      topics: ['None'],
      pricingModel: 'monthly',
      monthlyPriceKes: 0,
      oneTimePriceKes: 0,
      isOfficialCatalogue: false,
      currency: 'KES',
      status: 'draft',
    });
    const res = await request(app).get('/api/courses');
    expect(res.status).toBe(200);
    const slugs = (res.body.data.courses as Array<{ slug: string; packagePriceKes: number }>).map(
      (row) => row.slug,
    );
    expect(slugs).toContain('tableau-practitioners-live');
    expect(slugs).not.toContain(draft.slug);
    expect(res.body.data.courses[0].packagePriceKes).toBe(5000);
  });

  it('lists official catalogue slugs even when isOfficialCatalogue is unset', async () => {
    await Course.create({
      title: 'Advanced Excel',
      slug: 'advanced-excel',
      description: 'Excel for analysts',
      contentOverview: 'Spreadsheets',
      duration: 'Monthly',
      level: 'Intermediate',
      learningOutcomes: ['Analyse'],
      topics: ['Excel'],
      pricingModel: 'one_time',
      monthlyPriceKes: 0,
      oneTimePriceKes: 0,
      isOfficialCatalogue: false,
      currency: 'KES',
      status: 'published',
    });
    const res = await request(app).get('/api/courses');
    expect(res.status).toBe(200);
    const titles = (res.body.data.courses as Array<{ title: string }>).map((row) => row.title);
    expect(titles).toContain('Advanced Excel');
    expect(res.body.data.courses[0].packagePriceKes).toBe(5000);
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
    expect(res.body.data.payment.amount).toBe(5000);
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
      billingType: 'monthly',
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
    const course = await seedMonthlyCourse();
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
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.payment.status).toBe('pending');
    expect(res.body.data.payment.mode).toBe('manual');
    expect(res.body.data.payment.amount).toBe(5000);
    expect(res.body.data.accountCreated).toBe(true);

    const twoCourses = await Course.create({
      title: 'Tableau Test',
      slug: 'tableau-test-multi',
      description: 'Second course',
      contentOverview: 'Viz',
      duration: 'Self-paced',
      level: 'Beginner',
      learningOutcomes: ['Chart'],
      topics: ['Tableau'],
      pricingModel: 'monthly',
      oneTimePriceKes: 0,
      monthlyPriceKes: 4000,
      isOfficialCatalogue: true,
      currency: 'KES',
      status: 'published',
    });

    const multi = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Multi Buyer',
      email: 'multi-buyer@dasi.test',
      phoneNumber: '0715238010',
      password: 'Password123!',
      courseIds: [course._id.toString(), twoCourses._id.toString()],
      paymentMethod: 'mpesa',
    });
    expect(multi.status).toBe(201);
    expect(multi.body.data.payment.amount).toBe(5000);
    expect(multi.body.data.payment.selectedCourseIds?.length ?? 0).toBeGreaterThanOrEqual(2);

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
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    const paymentId = register.body.data.payment.id as string;

    const prematureVerify = await request(app)
      .post(`/api/payments/manage/${paymentId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(prematureVerify.status).toBe(400);

    const ownerToken = await loginStudent('manual-pay@dasi.test');
    const submitted = await submitRef(ownerToken, paymentId, 'QH7X2TEST01');
    expect(submitted.status).toBe(200);
    expect(submitted.body.data.payment.status).toBe('pending');

    const verify = await request(app)
      .post(`/api/payments/manage/${paymentId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(verifyPayload('QH7X2TEST01'));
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
      title: 'Power BI',
      slug: 'power-bi-test',
      description: 'BI track',
      contentOverview: 'DAX',
      duration: 'Self-paced',
      level: 'Intermediate',
      learningOutcomes: ['Report'],
      topics: ['Power BI'],
      pricingModel: 'monthly',
      oneTimePriceKes: 0,
      monthlyPriceKes: 4000,
      isOfficialCatalogue: true,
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
      courseIds: [otherCourse._id.toString()],
      paymentMethod: 'mpesa',
    });
    const rejectPaymentId = rejectRegister.body.data.payment.id as string;
    const rejectStudentToken = await loginStudent('reject-pay@dasi.test');
    await submitRef(rejectStudentToken, rejectPaymentId, 'REJECTREF01');
    const reject = await request(app)
      .post(`/api/payments/manage/${rejectPaymentId}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Reference not found on statement', confirm: true });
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

  it('charges sum of one-time prices for multiple courses at register-and-pay', async () => {
    const courseA = await seedCourse();
    const courseB = await Course.create({
      title: 'Tableau',
      slug: 'tableau-test-catalogue',
      description: 'Viz',
      contentOverview: 'Dashboards',
      duration: 'Self-paced',
      level: 'Intermediate',
      learningOutcomes: ['Visualize'],
      topics: ['Tableau'],
      pricingModel: 'monthly',
      oneTimePriceKes: 0,
      monthlyPriceKes: 4000,
      isOfficialCatalogue: true,
      currency: 'KES',
      status: 'published',
    });

    const res = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Multi Course',
      email: 'multi-course@dasi.test',
      phoneNumber: '0715238217',
      password: 'Password123!',
      courseIds: [courseA._id.toString(), courseB._id.toString()],
      paymentMethod: 'mpesa',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.payment.amount).toBe(5000);
    expect(res.body.data.selectedCourses?.length ?? res.body.data.courses?.length).toBeGreaterThanOrEqual(1);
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
      .send({ monthlyPriceKes: 5500, pricingModel: 'monthly', title: 'SQL Advanced' });

    expect(res.status).toBe(200);
    expect(res.body.data.course.monthlyPriceKes).toBe(5500);

    const publicList = await request(app).get('/api/courses');
    const updated = (publicList.body.data.courses as Array<{ id: string; monthlyPriceKes: number }>).find(
      (c) => c.id === course._id.toString(),
    );
    expect(updated?.monthlyPriceKes).toBe(5500);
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
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    expect(first.status).toBe(201);
    expect(first.body.data.accountCreated).toBe(false);
    expect(first.body.data.student.id).toBe(existing._id.toString());

    const { User } = await import('../src/models/User');
    expect(await User.countDocuments({ email: 'existing-student@dasi.test' })).toBe(1);
  });

  it('does not insert official courses unless apply is true', async () => {
    const { syncOfficialCatalogue } = await import('../src/services/courses/catalogueSeed');
    const dry = await syncOfficialCatalogue();
    expect(dry.applied).toBe(false);
    expect(dry.inserted).toEqual([]);
    expect(dry.missing).toHaveLength(6);
    expect(await Course.countDocuments()).toBe(0);
  });

  it('does not overwrite an existing course price or catalogue fields during sync', async () => {
    const course = await Course.create({
      title: 'Advanced Excel (institution title)',
      slug: 'advanced-excel',
      description: 'Institution description that must stay',
      contentOverview: 'Institution overview',
      duration: 'As published',
      level: 'Intermediate',
      learningOutcomes: ['Keep this outcome'],
      topics: ['Keep this topic'],
      pricingModel: 'one_time',
      monthlyPriceKes: 7200,
      oneTimePriceKes: 5000,
      isOfficialCatalogue: true,
      currency: 'KES',
      status: 'published',
    });
    const { syncOfficialCatalogue } = await import('../src/services/courses/catalogueSeed');
    await syncOfficialCatalogue({ apply: true });
    const stored = await Course.findById(course._id).lean();
    expect(stored?.monthlyPriceKes).toBe(7200);
    expect(stored?.oneTimePriceKes).toBe(5000);
    expect(stored?.pricingModel).toBe('one_time');
    expect(stored?.title).toBe('Advanced Excel (institution title)');
    expect(stored?.description).toBe('Institution description that must stay');
  });

  async function seedNamedCourse(title: string, slug: string) {
    return Course.create({
      title,
      slug,
      description: title,
      contentOverview: title,
      duration: 'Monthly',
      level: 'Beginner',
      learningOutcomes: ['Study'],
      topics: ['Practice'],
      pricingModel: 'monthly',
      monthlyPriceKes: 0,
      oneTimePriceKes: 0,
      isOfficialCatalogue: true,
      currency: 'KES',
      status: 'published',
    });
  }

  it('charges KSh 5000 for one, three, or six selected courses', async () => {
    const titles = ['Advanced Excel', 'KoboToolbox', 'SPSS', 'Tableau', 'SQL', 'Power BI'];
    const courses = [];
    for (const [index, title] of titles.entries()) {
      courses.push(await seedNamedCourse(title, `pkg-${index}`));
    }
    for (const count of [1, 3, 6]) {
      const res = await request(app).post('/api/payments/register-and-pay').send({
        fullName: `Package ${count}`,
        email: `package-${count}@dasi.test`,
        phoneNumber: `07152381${count}0`,
        password: 'Password123!',
        courseIds: courses.slice(0, count).map((course) => course._id.toString()),
        paymentMethod: 'mpesa',
      });
      expect(res.status).toBe(201);
      expect(res.body.data.payment.amount).toBe(5000);
      expect(res.body.data.payment.status).toBe('pending');
    }
  });

  it('shows the official M-Pesa recipient and keeps registration payment pending', async () => {
    const previous = process.env.MPESA_MANUAL_RECIPIENT;
    delete process.env.MPESA_MANUAL_RECIPIENT;
    try {
      const status = await request(app).get('/api/payments/mpesa/status');
      expect(status.body.data.recipientConfigured).toBe(true);
      expect(status.body.data.manualRecipient).toBe('+254715238217');
      expect(status.body.data.packagePriceKes).toBe(5000);
      expect(String(status.body.data.notice)).not.toMatch(/awaiting configuration/i);
      const course = await seedCourse();
      const res = await request(app).post('/api/payments/register-and-pay').send({
        fullName: 'Official Recipient',
        email: 'official-recipient@dasi.test',
        phoneNumber: '0715238099',
        password: 'Password123!',
        courseIds: [course._id.toString()],
        paymentMethod: 'mpesa',
      });
      expect(res.status).toBe(201);
      expect(res.body.data.payment.amount).toBe(5000);
      expect(res.body.data.payment.status).toBe('pending');
    } finally {
      process.env.MPESA_MANUAL_RECIPIENT = previous;
    }
  });

  it('rejects a duplicate M-Pesa transaction reference', async () => {
    const course = await seedCourse();
    const first = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'First Ref',
      email: 'first-ref@dasi.test',
      phoneNumber: '0715238091',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    await submitRef(await loginStudent('first-ref@dasi.test'), first.body.data.payment.id, 'SHAREDREF99');
    const second = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Second Ref',
      email: 'second-ref@dasi.test',
      phoneNumber: '0715238092',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    const dup = await submitRef(
      await loginStudent('second-ref@dasi.test'),
      second.body.data.payment.id,
      'SHAREDREF99',
    );
    expect(dup.status).toBe(409);
  });

  async function superAdminToken() {
    const admin = await createUser({
      email: 'settings-admin@dasi.test',
      password: 'Password123!',
      role: 'super_admin',
    });
    return accessTokenFor(admin._id.toString(), 'super_admin');
  }

  it('saves the M-Pesa recipient and reloads it for Super Admin', async () => {
    const token = await superAdminToken();
    const saved = await request(app)
      .patch('/api/super-admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ mpesaManualRecipient: '0715238217', confirmRecipient: true });
    expect(saved.status).toBe(200);
    expect(saved.body.data.manualRecipient).toBe('+254715238217');
    expect(saved.body.data.recipientConfigured).toBe(true);

    const reloaded = await request(app)
      .get('/api/super-admin/settings')
      .set('Authorization', `Bearer ${token}`);
    expect(reloaded.status).toBe(200);
    expect(reloaded.body.data.manualRecipient).toBe('+254715238217');
    expect(reloaded.body.data.recipientConfigured).toBe(true);
    expect(reloaded.body.data.publicRegistrationEnabled).toBe(true);
    expect(reloaded.body.data.maintenanceMode).toBe(false);
  });

  it('rejects an invalid M-Pesa recipient without saving it', async () => {
    const token = await superAdminToken();
    await request(app)
      .patch('/api/super-admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ mpesaManualRecipient: '+254715238217', confirmRecipient: true });
    const rejected = await request(app)
      .patch('/api/super-admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ mpesaManualRecipient: '12345', confirmRecipient: true });
    expect(rejected.status).toBe(400);
    expect(rejected.body.success).not.toBe(true);

    const reloaded = await request(app)
      .get('/api/super-admin/settings')
      .set('Authorization', `Bearer ${token}`);
    expect(reloaded.body.data.manualRecipient).toBe('+254715238217');
  });

  it('does not treat an arbitrary Kenyan mobile as the confirmed recipient without confirmation', async () => {
    const token = await superAdminToken();
    const denied = await request(app)
      .patch('/api/super-admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ mpesaManualRecipient: '0715238099' });
    expect(denied.status).toBe(400);

    const saved = await request(app)
      .patch('/api/super-admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ mpesaManualRecipient: '0715238099', confirmRecipient: true });
    expect(saved.status).toBe(200);
    expect(saved.body.data.manualRecipient).toBe('+254715238099');

    const restored = await request(app)
      .patch('/api/super-admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ mpesaManualRecipient: '+254715238217', confirmRecipient: true });
    expect(restored.body.data.manualRecipient).toBe('+254715238217');
  });

  it('refuses settings changes from anonymous users and students', async () => {
    const anonymous = await request(app)
      .patch('/api/super-admin/settings')
      .send({ maintenanceMode: true });
    expect(anonymous.status).toBe(401);

    const student = await createUser({
      email: 'settings-student@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const forbidden = await request(app)
      .patch('/api/super-admin/settings')
      .set('Authorization', `Bearer ${accessTokenFor(student._id.toString(), 'student')}`)
      .send({ publicRegistrationEnabled: false });
    expect(forbidden.status).toBe(403);
  });

  it('closes and reopens public registration without blocking existing login', async () => {
    const token = await superAdminToken();
    const course = await seedCourse();
    await createUser({
      email: 'existing-student@dasi.test',
      password: 'Password123!',
      role: 'student',
    });

    const closed = await request(app)
      .patch('/api/super-admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ publicRegistrationEnabled: false, maintenanceMode: false });
    expect(closed.status).toBe(200);
    expect(closed.body.data.publicRegistrationEnabled).toBe(false);

    const blocked = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Blocked Student',
      email: 'blocked-student@dasi.test',
      phoneNumber: '0715238111',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    expect(blocked.status).toBe(403);
    expect(String(blocked.body.message)).toMatch(/registration is closed/i);

    const accountRegister = await request(app).post('/api/auth/register').send({
      fullName: 'Blocked Account',
      email: 'blocked-account@dasi.test',
      phoneNumber: '0710000099',
      password: 'Password123!',
    });
    expect(accountRegister.status).toBe(403);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'existing-student@dasi.test', password: 'Password123!' });
    expect(loginRes.status).toBe(200);

    const reopened = await request(app)
      .patch('/api/super-admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ publicRegistrationEnabled: true });
    expect(reopened.body.data.publicRegistrationEnabled).toBe(true);

    const allowed = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Allowed Student',
      email: 'allowed-student@dasi.test',
      phoneNumber: '0715238112',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    expect(allowed.status).toBe(201);
    expect(allowed.body.data.payment.status).toBe('pending');
    expect(allowed.body.data.payment.amount).toBe(5000);
  });

  it('pauses new registration in maintenance mode and keeps Super Admin access', async () => {
    const token = await superAdminToken();
    const course = await seedCourse();
    const adminLogin = await createUser({
      email: 'maintenance-admin@dasi.test',
      password: 'Password123!',
      role: 'super_admin',
    });

    const enabled = await request(app)
      .patch('/api/super-admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ maintenanceMode: true, publicRegistrationEnabled: true });
    expect(enabled.status).toBe(200);
    expect(enabled.body.data.maintenanceMode).toBe(true);

    const status = await request(app).get('/api/site/status');
    expect(status.status).toBe(200);
    expect(status.body.data.maintenanceMode).toBe(true);
    expect(status.body.data.registrationOpen).toBe(false);
    expect(String(status.body.data.notice)).toMatch(/maintenance/i);

    const blocked = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Maintenance Student',
      email: 'maintenance-student@dasi.test',
      phoneNumber: '0715238113',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    expect(blocked.status).toBe(403);
    expect(String(blocked.body.message)).toMatch(/maintenance mode/i);

    const student = await createUser({
      email: 'maintenance-existing@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const studentLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: student.email, password: 'Password123!' });
    expect(studentLogin.status).toBe(200);

    const adminStillIn = await request(app)
      .post('/api/auth/login')
      .send({ email: adminLogin.email, password: 'Password123!' });
    expect(adminStillIn.status).toBe(200);
    const settingsDuringMaintenance = await request(app)
      .get('/api/super-admin/settings')
      .set('Authorization', `Bearer ${token}`);
    expect(settingsDuringMaintenance.status).toBe(200);
    expect(settingsDuringMaintenance.body.data.maintenanceMode).toBe(true);

    const disabled = await request(app)
      .patch('/api/super-admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ maintenanceMode: false });
    expect(disabled.body.data.maintenanceMode).toBe(false);
    const clear = await request(app).get('/api/site/status');
    expect(clear.body.data.maintenanceMode).toBe(false);
    expect(clear.body.data.registrationOpen).toBe(true);
  });

  it('ignores a forged M-Pesa callback and leaves the payment pending', async () => {
    const course = await seedCourse();
    const registered = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Callback Student',
      email: 'callback-student@dasi.test',
      phoneNumber: '0710000201',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    const paymentId = registered.body.data.payment.id as string;
    await Payment.updateOne({ _id: paymentId }, { $set: { checkoutRequestId: 'ws_CO_FORGED' } });
    const forged = await request(app).post('/api/payments/mpesa/callback').send({
      Body: {
        stkCallback: {
          CheckoutRequestID: 'ws_CO_FORGED',
          ResultCode: 0,
          ResultDesc: 'Success',
          CallbackMetadata: { Item: [{ Name: 'Amount', Value: 5000 }] },
        },
      },
    });
    expect(forged.status).toBe(200);
    expect(forged.body.data.activated).toBe(false);
    const stored = await Payment.findById(paymentId);
    expect(stored?.status).toBe('pending');
    const access = await request(app)
      .get(`/api/courses/id/${course._id.toString()}/lessons`)
      .set('Authorization', `Bearer ${accessTokenFor(registered.body.data.student.id, 'student')}`);
    expect(access.status).toBe(403);
  });

  it('rejects a second concurrent submission of the same transaction reference', async () => {
    const course = await seedCourse();
    const first = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Race One',
      email: 'race-one@dasi.test',
      phoneNumber: '0710000202',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    const second = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Race Two',
      email: 'race-two@dasi.test',
      phoneNumber: '0710000203',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    const tokenA = await loginStudent('race-one@dasi.test');
    const tokenB = await loginStudent('race-two@dasi.test');
    const [a, b] = await Promise.all([
      submitRef(tokenA, first.body.data.payment.id, 'RACEREF100'),
      submitRef(tokenB, second.body.data.payment.id, 'RACEREF100'),
    ]);
    const statuses = [a.status, b.status].sort();
    expect(statuses).toEqual([200, 409]);
    const saved = await Payment.countDocuments({ transactionReference: 'RACEREF100' });
    expect(saved).toBe(1);
  });

  it('allows multiple pending payments with no transaction reference', async () => {
    const course = await seedCourse();
    const first = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Pending One',
      email: 'pending-one@dasi.test',
      phoneNumber: '0710000301',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    const second = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Pending Two',
      email: 'pending-two@dasi.test',
      phoneNumber: '0710000302',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    const stored = await Payment.find({}).sort({ createdAt: 1 });
    expect(stored).toHaveLength(2);
    expect(stored.every((row) => row.status === 'pending')).toBe(true);
    expect(stored.every((row) => row.transactionReference === undefined)).toBe(true);
    const raw = await Payment.collection.find({}).project({ transactionReference: 1 }).toArray();
    expect(raw.every((row) => !Object.prototype.hasOwnProperty.call(row, 'transactionReference'))).toBe(true);
  });

  it('keeps the first pending payment intact when another pending payment is created', async () => {
    const course = await seedCourse();
    const first = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Keep Pending',
      email: 'keep-pending@dasi.test',
      phoneNumber: '0710000303',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    const paymentId = first.body.data.payment.id as string;
    const before = await Payment.collection.findOne({ _id: new mongoose.Types.ObjectId(paymentId) });
    await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Later Pending',
      email: 'later-pending@dasi.test',
      phoneNumber: '0710000304',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    const after = await Payment.collection.findOne({ _id: new mongoose.Types.ObjectId(paymentId) });
    expect(after?.status).toBe('pending');
    expect(after?.amount).toBe(before?.amount);
    expect(String(after?.student)).toBe(String(before?.student));
    expect(Object.prototype.hasOwnProperty.call(after ?? {}, 'transactionReference')).toBe(false);
  });

  it('does not treat empty-string transaction references as unique collisions', async () => {
    const course = await seedCourse();
    const studentA = await createUser({
      email: 'empty-ref-a@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    const studentB = await createUser({
      email: 'empty-ref-b@dasi.test',
      password: 'Password123!',
      role: 'student',
    });
    await Payment.createIndexes();
    const base = {
      course: course._id,
      selectedCourseIds: [course._id],
      pricingModel: 'one_time' as const,
      amount: 5000,
      currency: 'KES',
      provider: 'mpesa' as const,
      mode: 'manual' as const,
      verificationMethod: 'manual' as const,
      phoneNumber: '+254710000305',
      status: 'pending' as const,
      transactionReference: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const result = await Payment.collection.insertMany([
      { ...base, student: studentA._id },
      { ...base, student: studentB._id },
    ]);
    expect(result.insertedCount).toBe(2);
  });

  it('rejects unauthenticated transaction-reference submit and another student\'s payment', async () => {
    const course = await seedCourse();
    const owner = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Owner Ref',
      email: 'owner-ref@dasi.test',
      phoneNumber: '0710000301',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    const paymentId = owner.body.data.payment.id as string;
    const anonymous = await request(app).post('/api/payments/submit-reference').send({
      paymentId,
      transactionReference: 'ANONREF001',
    });
    expect(anonymous.status).toBe(401);

    await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Other Ref',
      email: 'other-ref@dasi.test',
      phoneNumber: '0710000302',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    const otherToken = await loginStudent('other-ref@dasi.test');
    const stolen = await submitRef(otherToken, paymentId, 'STEALREF01');
    expect(stolen.status).toBe(403);
    const stored = await Payment.findById(paymentId);
    expect(stored?.transactionReference).toBeUndefined();
  });

  it('requires matching reference and amount before Super Admin verify and writes an audit log', async () => {
    const course = await seedCourse();
    const admin = await createUser({
      email: 'sa-verify-audit@dasi.test',
      password: 'Password123!',
      role: 'super_admin',
    });
    const adminToken = accessTokenFor(admin._id.toString(), 'super_admin');
    const registered = await request(app).post('/api/payments/register-and-pay').send({
      fullName: 'Audit Verify',
      email: 'audit-verify@dasi.test',
      phoneNumber: '0710000303',
      password: 'Password123!',
      courseIds: [course._id.toString()],
      paymentMethod: 'mpesa',
    });
    const paymentId = registered.body.data.payment.id as string;
    await submitRef(await loginStudent('audit-verify@dasi.test'), paymentId, 'AUDITREF01');

    const wrongRef = await request(app)
      .post(`/api/payments/manage/${paymentId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(verifyPayload('WRONGREF01'));
    expect(wrongRef.status).toBe(400);
    expect((await Payment.findById(paymentId))?.status).toBe('pending');

    const wrongAmount = await request(app)
      .post(`/api/payments/manage/${paymentId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(verifyPayload('AUDITREF01', 1));
    expect(wrongAmount.status).toBe(400);

    const ok = await request(app)
      .post(`/api/payments/manage/${paymentId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(verifyPayload('AUDITREF01'));
    expect(ok.status).toBe(200);
    const log = await AuditLog.findOne({ action: 'payment.manual_verify', resource: `payment:${paymentId}` });
    expect(log?.success).toBe(true);
    expect(log?.metadata?.confirmAccessGrant).toBe(true);
    expect(log?.metadata?.typedTransactionReference).toBe('AUDITREF01');
    expect(log?.metadata?.previousStatus).toBe('pending');
  });
});

