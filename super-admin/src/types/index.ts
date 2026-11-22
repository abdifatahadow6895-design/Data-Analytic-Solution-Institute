/**
 * Platform roles (canonical values stored in JWT / database).
 * Display labels: SUPER_ADMIN, TEACHER, STUDENT.
 * Super Admin is the sole management authority.
 */
export type UserRole = 'super_admin' | 'teacher' | 'student';

export const USER_ROLES = {
  SUPER_ADMIN: 'super_admin',
  TEACHER: 'teacher',
  STUDENT: 'student',
} as const satisfies Record<string, UserRole>;

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}
