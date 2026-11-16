import type { UserRole } from '@/types';

/** Default landing path for each authenticated role in this management app. */
export function roleHomePath(role: UserRole): string {
  switch (role) {
    case 'super_admin':
    case 'admin':
      // Consolidated management console — Admin operations live under Super Admin UI.
      return '/super-admin/dashboard';
    case 'teacher':
      return '/teacher';
    case 'student':
      return '/student';
    default: {
      const _exhaustive: never = role;
      return _exhaustive;
    }
  }
}

export const ROLE_DISPLAY_LABEL: Record<UserRole, string> = {
  super_admin: 'SUPER_ADMIN',
  admin: 'ADMIN',
  teacher: 'TEACHER',
  student: 'STUDENT',
};
