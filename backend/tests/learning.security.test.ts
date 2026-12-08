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
import { Assignment } from '../src/models/Assignment';
import { Course } from '../src/models/Course';
import { Enrollment } from '../src/models/Enrollment';
import { Lesson } from '../src/models/Lesson';
import { Notification } from '../src/models/Notification';
import { Subscription } from '../src/models/Subscription';
import { LiveSession } from '../src/models/LiveSession';
import { runSubscriptionNotificationSweep } from '../src/services/notifications/subscriptionSweep';

const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');

describe('Learning materials, assessments and notices', () => {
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
    for (const key of Object.keys(mongoose.connection.collections)) {
      await mongoose.connection.collections[key].deleteMany({});
    }
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongo) await mongo.stop();
  });

  async function seedAccess(billingType: 'monthly' | 'one_time' = 'monthly') {
    const admin = await createUser({ email: 'sa-learn@dasi.test', password: 'Password123!', role: 'super_admin' });
    const teacher = await createUser({ email: 'teacher-learn@dasi.test', password: 'Password123!', role: 'teacher' });
    const student = await createUser({ email: 'student-learn@dasi.test', password: 'Password123!', role: 'student' });
    const outsider = await createUser({ email: 'out-learn@dasi.test', password: 'Password123!', role: 'student' });
    const course = await Course.create({
      title: 'SQL',
      slug: `sql-learn-${Date.now()}`,
      description: 'SQL',
      monthlyPriceKes: 4000,
      pricingModel: 'monthly',
      status: 'published',
    });
    const lesson = await Lesson.create({
      course: course._id,
      title: 'Select',
      description: 'Queries',
      order: 1,
      isPublished: true,
    });
    await Enrollment.create({ student: student._id, course: course._id, status: 'active' });
    await Subscription.create({
      student: student._id,
      course: course._id,
      billingType,
      status: 'active',
      startsAt: new Date(),
      expiresAt: billingType === 'one_time' ? new Date('2099-12-31') : new Date(Date.now() + 20 * 86400000),
    });
    await LiveSession.create({
      title: 'SQL clinic',
      course: course._id,
      teacher: teacher._id,
      description: 'Practice',
      startsAt: new Date(Date.now() + 86400000),
      endsAt: new Date(Date.now() + 90000000),
      platform: 'zoom',
      meetingUrl: 'https://zoom.example/sql',
      createdBy: admin._id,
    });
    return { admin, teacher, student, outsider, course, lesson };
  }

  it('stores a PDF privately and allows only eligible students to download it', async () => {
    const { admin, student, outsider, course, lesson } = await seedAccess('one_time');
    const upload = await request(app)
      .post('/api/learning/materials')
      .set('Authorization', `Bearer ${accessTokenFor(admin._id.toString(), 'super_admin')}`)
      .field('courseId', course._id.toString())
      .field('lessonId', lesson._id.toString())
      .field('title', 'SQL notes')
      .field('description', 'Week 1')
      .field('topic', 'Queries')
      .attach('file', PDF, 'notes.pdf');
    expect(upload.status).toBe(201);
    const materialId = upload.body.data.material.id as string;

    const hidden = await request(app)
      .get(`/api/learning/materials/${materialId}/file`)
      .set('Authorization', `Bearer ${accessTokenFor(student._id.toString(), 'student')}`);
    expect(hidden.status).toBe(404);

    await request(app)
      .patch(`/api/learning/materials/${materialId}`)
      .set('Authorization', `Bearer ${accessTokenFor(admin._id.toString(), 'super_admin')}`)
      .send({ isPublished: true });

    const allowed = await request(app)
      .get(`/api/learning/materials/${materialId}/file`)
      .set('Authorization', `Bearer ${accessTokenFor(student._id.toString(), 'student')}`);
    expect(allowed.status).toBe(200);
    expect(allowed.headers['content-type']).toContain('application/pdf');

    const denied = await request(app)
      .get(`/api/learning/materials/${materialId}/file`)
      .set('Authorization', `Bearer ${accessTokenFor(outsider._id.toString(), 'student')}`);
    expect(denied.status).toBe(403);

    const publicFile = await request(app).get(`/storage/materials/${upload.body.data.material.id}.pdf`);
    expect(publicFile.status).toBe(404);
  });

  it('lets an assigned teacher create an assignment and a student submit it', async () => {
    const { teacher, student, outsider, course } = await seedAccess();
    const created = await request(app)
      .post('/api/learning/assignments')
      .set('Authorization', `Bearer ${accessTokenFor(teacher._id.toString(), 'teacher')}`)
      .send({
        courseId: course._id.toString(),
        title: 'Write a join',
        description: 'Explain an inner join',
        deadline: new Date(Date.now() + 86400000).toISOString(),
        maxMarks: 20,
      });
    expect(created.status).toBe(201);
    const assignmentId = created.body.data.assignment.id as string;

    const blocked = await request(app)
      .post(`/api/learning/assignments/${assignmentId}/submit`)
      .set('Authorization', `Bearer ${accessTokenFor(outsider._id.toString(), 'student')}`)
      .send({ text: 'I should not submit' });
    expect(blocked.status).toBe(403);

    const submitted = await request(app)
      .post(`/api/learning/assignments/${assignmentId}/submit`)
      .set('Authorization', `Bearer ${accessTokenFor(student._id.toString(), 'student')}`)
      .send({ text: 'An inner join keeps matching rows.' });
    expect(submitted.status).toBe(201);
  });

  it('grades a quiz on the server and issues a certificate only after requirements are met', async () => {
    const { admin, student, course, lesson } = await seedAccess();
    const studentToken = accessTokenFor(student._id.toString(), 'student');
    const adminToken = accessTokenFor(admin._id.toString(), 'super_admin');

    const quiz = await request(app)
      .post('/api/learning/quizzes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        courseId: course._id.toString(),
        title: 'SQL check',
        passingScore: 1,
        questions: [{ prompt: 'SELECT reads data?', options: ['No', 'Yes'], correctIndex: 1, marks: 1 }],
      });
    expect(quiz.status).toBe(201);

    const early = await request(app)
      .post('/api/learning/certificates')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ courseId: course._id.toString(), studentId: student._id.toString() });
    expect(early.status).toBe(400);

    const studentIssue = await request(app)
      .post('/api/learning/certificates')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ courseId: course._id.toString(), studentId: student._id.toString() });
    expect(studentIssue.status).toBe(403);

    await request(app)
      .post(`/api/learning/lessons/${lesson._id.toString()}/complete`)
      .set('Authorization', `Bearer ${studentToken}`);
    const attempt = await request(app)
      .post(`/api/learning/quizzes/${quiz.body.data.quiz.id}/attempt`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answers: [1] });
    expect(attempt.status).toBe(201);
    expect(attempt.body.data.passed).toBe(true);

    const issued = await request(app)
      .post('/api/learning/certificates')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ courseId: course._id.toString(), studentId: student._id.toString() });
    expect(issued.status).toBe(201);
    const code = issued.body.data.certificate.verificationCode as string;
    const verify = await request(app).get(`/api/learning/certificates/verify/${code}`);
    expect(verify.status).toBe(200);
    expect(verify.body.data.certificate.course).toBe('SQL');
  });

  it('sends one expiry notice per subscription window and leaves one-time access unchanged', async () => {
    const { student, course } = await seedAccess('one_time');
    const monthly = await Subscription.create({
      student: student._id,
      course: course._id,
      billingType: 'monthly',
      status: 'active',
      startsAt: new Date(Date.now() - 40 * 86400000),
      expiresAt: new Date(Date.now() - 1000),
    });
    await runSubscriptionNotificationSweep();
    await runSubscriptionNotificationSweep();
    const expired = await Notification.countDocuments({
      user: student._id,
      kind: 'subscription_expired',
      dedupeKey: `expired:${monthly._id.toString()}:${monthly.expiresAt.toISOString()}`,
    });
    expect(expired).toBe(1);
    const historical = await Subscription.findOne({ student: student._id, billingType: 'one_time' });
    expect(historical?.status).toBe('active');
  });

  it('rejects a non-PDF upload, a late assignment, and a student price change', async () => {
    const { admin, student, course } = await seedAccess();
    const bad = await request(app)
      .post('/api/learning/materials')
      .set('Authorization', `Bearer ${accessTokenFor(admin._id.toString(), 'super_admin')}`)
      .field('courseId', course._id.toString())
      .field('title', 'Not a pdf')
      .attach('file', Buffer.from('hello'), 'notes.txt');
    expect(bad.status).toBe(400);

    const assignment = await request(app)
      .post('/api/learning/assignments')
      .set('Authorization', `Bearer ${accessTokenFor(admin._id.toString(), 'super_admin')}`)
      .send({
        courseId: course._id.toString(),
        title: 'Late work',
        deadline: new Date(Date.now() - 60_000).toISOString(),
      });
    const late = await request(app)
      .post(`/api/learning/assignments/${assignment.body.data.assignment.id}/submit`)
      .set('Authorization', `Bearer ${accessTokenFor(student._id.toString(), 'student')}`)
      .send({ text: 'too late' });
    expect(late.status).toBe(400);

    const price = await request(app)
      .patch(`/api/payments/manage/courses/${course._id.toString()}`)
      .set('Authorization', `Bearer ${accessTokenFor(student._id.toString(), 'student')}`)
      .send({ monthlyPriceKes: 1 });
    expect(price.status).toBe(403);
  });

  it('does not let a teacher list unpublished assignments from courses they cannot manage', async () => {
    const { admin, teacher, course } = await seedAccess();
    const stranger = await createUser({
      email: 'teacher-stranger@dasi.test',
      password: 'Password123!',
      role: 'teacher',
    });
    const secretCourse = await Course.create({
      title: 'Hidden SPSS',
      slug: `hidden-spss-${Date.now()}`,
      description: 'Secret',
      monthlyPriceKes: 4000,
      pricingModel: 'monthly',
      status: 'draft',
    });
    await Assignment.create({
      course: secretCourse._id,
      title: 'Unpublished exam',
      description: 'Answer key: B',
      deadline: new Date(Date.now() + 86400000),
      maxMarks: 10,
      isPublished: false,
      createdBy: admin._id,
    });

    const unscoped = await request(app)
      .get('/api/learning/assignments')
      .set('Authorization', `Bearer ${accessTokenFor(stranger._id.toString(), 'teacher')}`);
    expect(unscoped.status).toBe(400);
    expect(JSON.stringify(unscoped.body)).not.toMatch(/Answer key/);

    const otherCourse = await request(app)
      .get(`/api/learning/assignments?courseId=${secretCourse._id.toString()}`)
      .set('Authorization', `Bearer ${accessTokenFor(stranger._id.toString(), 'teacher')}`);
    expect(otherCourse.status).toBe(403);
    expect(JSON.stringify(otherCourse.body)).not.toMatch(/Answer key/);

    const assigned = await request(app)
      .get(`/api/learning/assignments?courseId=${course._id.toString()}`)
      .set('Authorization', `Bearer ${accessTokenFor(teacher._id.toString(), 'teacher')}`);
    expect(assigned.status).toBe(200);
    expect(
      (assigned.body.data.assignments as Array<{ courseId: string }>).every(
        (row) => row.courseId === course._id.toString(),
      ),
    ).toBe(true);
  });
});
