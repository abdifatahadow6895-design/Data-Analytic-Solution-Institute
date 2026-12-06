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
import { Enrollment } from '../src/models/Enrollment';
import { Subscription } from '../src/models/Subscription';
import { LiveSession } from '../src/models/LiveSession';

describe('Live Sessions access control', () => {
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
    if (mongo) {
      await mongo.stop();
    }
  });

  async function seedSession(options?: {
    startsAt?: Date;
    endsAt?: Date;
    status?: 'scheduled' | 'cancelled' | 'completed';
  }) {
    const admin = await createUser({
      email: 'ops-sa@dasi.test',
      password: 'Password123!',
      role: 'super_admin',
      fullName: 'Super Admin User',
    });
    const teacher = await createUser({
      email: 'teacher@dasi.test',
      password: 'Password123!',
      role: 'teacher',
      fullName: 'Teacher One',
    });
    const otherTeacher = await createUser({
      email: 'teacher2@dasi.test',
      password: 'Password123!',
      role: 'teacher',
      fullName: 'Teacher Two',
    });
    const student = await createUser({
      email: 'student@dasi.test',
      password: 'Password123!',
      role: 'student',
      fullName: 'Student One',
    });
    const outsider = await createUser({
      email: 'outsider@dasi.test',
      password: 'Password123!',
      role: 'student',
      fullName: 'Student Outsider',
    });

    const course = await Course.create({
      title: 'Data Analytics Fundamentals',
      slug: 'data-analytics-fundamentals',
      description: 'Fundamentals programme',
      monthlyPriceKes: 3500,
      status: 'published',
    });
    const otherCourse = await Course.create({
      title: 'Python for Analysts',
      slug: 'python-for-analysts',
      description: 'Python programme',
      monthlyPriceKes: 4500,
      status: 'published',
    });

    const now = Date.now();
    const startsAt = options?.startsAt ?? new Date(now - 5 * 60 * 1000);
    const endsAt = options?.endsAt ?? new Date(now + 55 * 60 * 1000);

    const session = await LiveSession.create({
      title: 'Live clinic: cleaning workflows',
      course: course._id,
      teacher: teacher._id,
      description: 'Hands-on clinic covering spreadsheet cleaning and KPI charts.',
      startsAt,
      endsAt,
      platform: 'google_meet',
      meetingUrl: 'https://meet.google.com/abc-defg-hij',
      status: options?.status ?? 'scheduled',
      createdBy: admin._id,
    });

    return {
      admin,
      teacher,
      otherTeacher,
      student,
      outsider,
      course,
      otherCourse,
      session,
    };
  }

  it('super admin can create and list live sessions', async () => {
    const admin = await createUser({
      email: 'sa-create@dasi.test',
      password: 'Password123!',
      role: 'super_admin',
    });
    const teacher = await createUser({
      email: 'teacher-create@dasi.test',
      password: 'Password123!',
      role: 'teacher',
    });
    const course = await Course.create({
      title: 'BI Reporting',
      slug: 'bi-reporting',
      description: 'BI programme',
      monthlyPriceKes: 4000,
      status: 'published',
    });

    const token = accessTokenFor(admin._id.toString(), 'super_admin');
    const startsAt = new Date(Date.now() + 60 * 60 * 1000);
    const endsAt = new Date(Date.now() + 2 * 60 * 60 * 1000);

    const createRes = await request(app)
      .post('/api/live-sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Dashboard critique workshop',
        courseId: course._id.toString(),
        teacherId: teacher._id.toString(),
        description: 'Review stakeholder dashboards and storytelling patterns.',
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        platform: 'zoom',
        meetingUrl: 'https://zoom.us/j/123456789',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.session.platform).toBe('zoom');

    const listRes = await request(app)
      .get('/api/live-sessions')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.sessions).toHaveLength(1);
  });

  it('students cannot create live sessions', async () => {
    const { student, course, teacher } = await seedSession({
      startsAt: new Date(Date.now() + 3600000),
      endsAt: new Date(Date.now() + 7200000),
    });
    const token = accessTokenFor(student._id.toString(), 'student');
    const res = await request(app)
      .post('/api/live-sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Unauthorized session',
        courseId: course._id.toString(),
        teacherId: teacher._id.toString(),
        description: 'Students must not create institute live sessions.',
        startsAt: new Date(Date.now() + 3600000).toISOString(),
        endsAt: new Date(Date.now() + 7200000).toISOString(),
        platform: 'google_meet',
        meetingUrl: 'https://meet.google.com/zzz-zzzz-zzz',
      });
    expect(res.status).toBe(403);
  });

  it('teacher only sees assigned sessions', async () => {
    const { teacher, otherTeacher, session } = await seedSession();
    const assigned = await request(app)
      .get('/api/live-sessions')
      .set('Authorization', `Bearer ${accessTokenFor(teacher._id.toString(), 'teacher')}`);
    expect(assigned.status).toBe(200);
    expect(assigned.body.data.sessions).toHaveLength(1);
    expect(assigned.body.data.sessions[0].id).toBe(session._id.toString());

    const other = await request(app)
      .get('/api/live-sessions')
      .set('Authorization', `Bearer ${accessTokenFor(otherTeacher._id.toString(), 'teacher')}`);
    expect(other.status).toBe(200);
    expect(other.body.data.sessions).toHaveLength(0);
  });

  it('rejects join without enrolment and paid subscription', async () => {
    const { student, session } = await seedSession();
    const token = accessTokenFor(student._id.toString(), 'student');
    const res = await request(app)
      .post(`/api/live-sessions/${session._id.toString()}/join`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('rejects join for unpaid or expired subscriptions', async () => {
    const { student, course, session } = await seedSession();
    await Enrollment.create({
      student: student._id,
      course: course._id,
      status: 'active',
    });
    await Subscription.create({
      student: student._id,
      course: course._id,
      status: 'unpaid',
      startsAt: new Date(Date.now() - 86400000),
      expiresAt: new Date(Date.now() + 86400000),
    });

    const unpaid = await request(app)
      .post(`/api/live-sessions/${session._id.toString()}/join`)
      .set('Authorization', `Bearer ${accessTokenFor(student._id.toString(), 'student')}`);
    expect(unpaid.status).toBe(403);

    await Subscription.deleteMany({});
    await Subscription.create({
      student: student._id,
      course: course._id,
      status: 'expired',
      startsAt: new Date(Date.now() - 10 * 86400000),
      expiresAt: new Date(Date.now() - 86400000),
    });

    const expired = await request(app)
      .post(`/api/live-sessions/${session._id.toString()}/join`)
      .set('Authorization', `Bearer ${accessTokenFor(student._id.toString(), 'student')}`);
    expect(expired.status).toBe(403);
  });

  it('allows enrolled paid student to join during live window', async () => {
    const { student, course, session } = await seedSession();
    await Enrollment.create({
      student: student._id,
      course: course._id,
      status: 'active',
    });
    await Subscription.create({
      student: student._id,
      course: course._id,
      status: 'active',
      startsAt: new Date(Date.now() - 86400000),
      expiresAt: new Date(Date.now() + 30 * 86400000),
    });

    const token = accessTokenFor(student._id.toString(), 'student');
    const listed = await request(app).get('/api/live-sessions').set('Authorization', `Bearer ${token}`);
    expect(listed.status).toBe(200);
    expect(JSON.stringify(listed.body)).not.toContain('meet.google.com');

    const res = await request(app)
      .post(`/api/live-sessions/${session._id.toString()}/join`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.meetingUrl).toContain('meet.google.com');
  });

  it('blocks students from other courses', async () => {
    const { outsider, otherCourse, session } = await seedSession();
    await Enrollment.create({
      student: outsider._id,
      course: otherCourse._id,
      status: 'active',
    });
    await Subscription.create({
      student: outsider._id,
      course: otherCourse._id,
      status: 'active',
      startsAt: new Date(Date.now() - 86400000),
      expiresAt: new Date(Date.now() + 30 * 86400000),
    });

    const res = await request(app)
      .post(`/api/live-sessions/${session._id.toString()}/join`)
      .set('Authorization', `Bearer ${accessTokenFor(outsider._id.toString(), 'student')}`);
    expect(res.status).toBe(403);
  });

  it('teacher cannot join another teacher session', async () => {
    const { otherTeacher, session } = await seedSession();
    const res = await request(app)
      .post(`/api/live-sessions/${session._id.toString()}/join`)
      .set('Authorization', `Bearer ${accessTokenFor(otherTeacher._id.toString(), 'teacher')}`);
    expect(res.status).toBe(403);
  });

  it('super admin can cancel and delete sessions', async () => {
    const { admin, session } = await seedSession({
      startsAt: new Date(Date.now() + 3600000),
      endsAt: new Date(Date.now() + 7200000),
    });
    const token = accessTokenFor(admin._id.toString(), 'super_admin');

    const cancelRes = await request(app)
      .post(`/api/live-sessions/${session._id.toString()}/cancel`)
      .set('Authorization', `Bearer ${token}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.session.status).toBe('cancelled');

    const deleteRes = await request(app)
      .delete(`/api/live-sessions/${session._id.toString()}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleteRes.status).toBe(200);
    expect(await LiveSession.findById(session._id)).toBeNull();
  });
});
