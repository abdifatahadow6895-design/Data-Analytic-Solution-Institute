import type { Express } from 'express';
import request from 'supertest';
import { User } from '../src/models/User';
import { hashPassword } from '../src/utils/password';
import type { UserRole, UserStatus } from '../src/types';
import { signAccessToken } from '../src/utils/tokens';

export async function createUser(options: {
  email: string;
  password: string;
  role: UserRole;
  fullName?: string;
  status?: UserStatus;
}) {
  const user = await User.create({
    fullName: options.fullName ?? 'Test User',
    email: options.email.toLowerCase(),
    passwordHash: await hashPassword(options.password),
    role: options.role,
    status: options.status ?? 'active',
    isEmailVerified: true,
  });
  return user;
}

export function accessTokenFor(userId: string, role: UserRole): string {
  return signAccessToken(userId, role);
}

export async function login(
  app: Express,
  email: string,
  password: string,
): Promise<{ accessToken: string; cookies: string[] }> {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  const raw = res.headers['set-cookie'];
  const cookies = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return {
    accessToken: res.body.data.accessToken as string,
    cookies,
  };
}
