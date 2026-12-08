import mongoose from 'mongoose';
import { Course } from '../../models/Course';
import { Payment } from '../../models/Payment';
import { RefreshToken } from '../../models/RefreshToken';
import { Subscription } from '../../models/Subscription';
import { User } from '../../models/User';
import { ApiError } from '../../utils/ApiError';
import { hashPassword } from '../../utils/password';
import { writeAuditLog } from '../audit/auditService';

export async function getStudentDirectoryProfile(studentId: string) {
  const student = await User.findById(studentId)
    .select('fullName email phoneNumber status role createdAt lastLoginAt')
    .lean();
  if (!student || student.role !== 'student') {
    throw new ApiError(404, 'Student not found');
  }
  const [payments, subscriptions] = await Promise.all([
    Payment.find({ student: student._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('course', 'title slug')
      .populate('selectedCourseIds', 'title slug')
      .lean(),
    Subscription.find({ student: student._id })
      .sort({ updatedAt: -1 })
      .populate('course', 'title slug')
      .lean(),
  ]);
  return {
    student: {
      id: student._id.toString(),
      fullName: student.fullName,
      email: student.email,
      phoneNumber: student.phoneNumber,
      status: student.status,
      createdAt: student.createdAt.toISOString(),
      lastLoginAt: student.lastLoginAt?.toISOString(),
    },
    payments: payments.map((row) => ({
      id: row._id.toString(),
      amount: row.amount,
      status: row.status,
      transactionReference: row.transactionReference,
      createdAt: row.createdAt.toISOString(),
      courseTitle: (row.course as { title?: string } | null)?.title,
    })),
    subscriptions: subscriptions.map((row) => ({
      id: row._id.toString(),
      status: row.status,
      billingType: row.billingType,
      startsAt: row.startsAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      courseTitle: (row.course as { title?: string } | null)?.title,
    })),
  };
}

export async function setManagedUserStatus(
  targetId: string,
  actorId: string,
  status: 'active' | 'suspended',
) {
  const user = await User.findById(targetId);
  if (!user) throw new ApiError(404, 'Account not found');
  if (user.role === 'super_admin') {
    const others = await User.countDocuments({
      role: 'super_admin',
      status: 'active',
      _id: { $ne: user._id },
    });
    if (status === 'suspended' && others === 0) {
      throw new ApiError(400, 'The last Super Admin account cannot be suspended');
    }
  }
  user.status = status;
  await user.save();
  if (status === 'suspended') {
    await RefreshToken.updateMany(
      { user: user._id, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );
  }
  await writeAuditLog({
    actorId,
    action: status === 'suspended' ? 'user.suspend' : 'user.reactivate',
    resource: `user:${user._id.toString()}`,
    success: true,
    metadata: { role: user.role, status },
  });
  return { id: user._id.toString(), role: user.role, status: user.status };
}

export async function inviteSuperAdmin(
  actorId: string,
  input: { fullName: string; email: string; password: string },
) {
  const email = input.email.toLowerCase().trim();
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }
  const user = await User.create({
    fullName: input.fullName.trim(),
    email,
    passwordHash: await hashPassword(input.password),
    role: 'super_admin',
    status: 'active',
    isEmailVerified: true,
  });
  await writeAuditLog({
    actorId,
    action: 'super_admin.invite',
    resource: `user:${user._id.toString()}`,
    success: true,
    metadata: { email },
  });
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    status: user.status,
  };
}

export async function listAdministrators() {
  const rows = await User.find({ role: 'super_admin' })
    .select('fullName email status createdAt lastLoginAt')
    .sort({ createdAt: 1 })
    .lean();
  return rows.map((row) => ({
    id: row._id.toString(),
    fullName: row.fullName,
    email: row.email,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    lastLoginAt: row.lastLoginAt?.toISOString(),
  }));
}

export async function assignTeachersToCourse(
  courseId: string,
  teacherIds: string[],
  actorId: string,
) {
  const course = await Course.findById(courseId);
  if (!course) throw new ApiError(404, 'Course not found');
  const unique = [...new Set(teacherIds)];
  if (unique.length > 0) {
    const teachers = await User.find({
      _id: { $in: unique.map((id) => new mongoose.Types.ObjectId(id)) },
      role: 'teacher',
      status: 'active',
    }).select('_id');
    if (teachers.length !== unique.length) {
      throw new ApiError(400, 'Only approved teachers can be assigned to a course');
    }
  }
  course.teacherIds = unique.map((id) => new mongoose.Types.ObjectId(id));
  await course.save();
  await writeAuditLog({
    actorId,
    action: 'course.teachers.assign',
    resource: `course:${courseId}`,
    success: true,
    metadata: { teacherIds: unique },
  });
  return {
    id: course._id.toString(),
    teacherIds: course.teacherIds.map((id) => id.toString()),
  };
}
