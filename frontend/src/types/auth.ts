import type { UserRole } from '@/types';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status?: 'active' | 'suspended' | 'pending' | 'rejected';
  phoneNumber?: string;
  isEmailVerified?: boolean;
}

export interface AuthSession {
  user: AuthUser;
  /** Real JWT access token kept in memory only — never localStorage. */
  accessToken: string | null;
  /** True when using DEV-only previewAs(); never treat as real auth. */
  isPreview: boolean;
}

export interface AuthContextValue {
  session: AuthSession | null;
  isAuthenticated: boolean;
  isPreview: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (input: {
    fullName: string;
    email: string;
    phoneNumber: string;
    password: string;
    passwordConfirm: string;
  }) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  /** DEV-only dashboard preview — gated by import.meta.env.DEV. */
  previewAs: (role: UserRole) => void;
  hasRole: (...roles: UserRole[]) => boolean;
  getAccessToken: () => string | null;
}
