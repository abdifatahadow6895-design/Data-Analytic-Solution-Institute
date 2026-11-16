import type { UserRole } from '@/types';

const SUPER_ADMIN_APP =
  import.meta.env.VITE_SUPER_ADMIN_APP_URL ?? 'http://localhost:5175';

/** Default landing path for each authenticated role. */
export function roleHomePath(role: UserRole): string {
  switch (role) {
    case 'super_admin':
    case 'admin':
      // Management console lives in the super-admin application.
      return `${SUPER_ADMIN_APP}/super-admin/dashboard`;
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
