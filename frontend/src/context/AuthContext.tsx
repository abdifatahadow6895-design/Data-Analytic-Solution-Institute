import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { UserRole } from '@/types';
import type { AuthContextValue, AuthSession, AuthUser } from '@/types/auth';
import {
  loginRequest,
  logoutRequest,
  meRequest,
  refreshRequest,
  registerRequest,
} from '@/services/authService';
import { setAccessTokenGetter, setAccessTokenSetter } from '@/services/api';

const PREVIEW_STORAGE_KEY = 'dasi_lms_preview_session';

const previewUsers: Record<UserRole, AuthUser> = {
  super_admin: {
    id: 'preview-super-admin',
    fullName: 'Suleiman Noor',
    email: 'superadmin@dasi.ac.ke',
    role: 'super_admin',
  },
  admin: {
    id: 'preview-admin',
    fullName: 'Amina Hassan',
    email: 'admin@dasi.ac.ke',
    role: 'admin',
  },
  teacher: {
    id: 'preview-teacher',
    fullName: 'James Otieno',
    email: 'teacher@dasi.ac.ke',
    role: 'teacher',
  },
  student: {
    id: 'preview-student',
    fullName: 'Fatuma Ali',
    email: 'student@dasi.ac.ke',
    role: 'student',
  },
};

function readPreviewSession(): AuthSession | null {
  if (!import.meta.env.DEV) return null;
  try {
    const raw = localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.isPreview || !parsed.user) return null;
    return { ...parsed, accessToken: null, isPreview: true };
  } catch {
    return null;
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Real authentication uses in-memory access tokens + HTTP-only refresh cookies.
 * previewAs is DEV-only and never counts as authenticated.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => readPreviewSession());
  const accessTokenRef = useRef<string | null>(null);

  const setAccessToken = useCallback((token: string | null) => {
    accessTokenRef.current = token;
    setSession((prev) => {
      if (!prev || prev.isPreview) return prev;
      return { ...prev, accessToken: token };
    });
  }, []);

  useEffect(() => {
    setAccessTokenGetter(() => accessTokenRef.current);
    setAccessTokenSetter(setAccessToken);
  }, [setAccessToken]);

  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      // Skip cookie refresh when a DEV preview session is active
      if (session?.isPreview) return;

      try {
        const data = await refreshRequest();
        if (cancelled) return;
        accessTokenRef.current = data.accessToken;
        localStorage.removeItem(PREVIEW_STORAGE_KEY);
        setSession({
          user: data.user,
          accessToken: data.accessToken,
          isPreview: false,
        });
      } catch {
        if (!cancelled && !session?.isPreview) {
          accessTokenRef.current = null;
          setSession(null);
        }
      }
    }

    void hydrate();
    return () => {
      cancelled = true;
    };
    // Intentionally run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await loginRequest(email, password);
    accessTokenRef.current = data.accessToken;
    localStorage.removeItem(PREVIEW_STORAGE_KEY);
    setSession({
      user: data.user,
      accessToken: data.accessToken,
      isPreview: false,
    });
    return data.user;
  }, []);

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    const data = await registerRequest(fullName, email, password);
    accessTokenRef.current = data.accessToken;
    localStorage.removeItem(PREVIEW_STORAGE_KEY);
    setSession({
      user: data.user,
      accessToken: data.accessToken,
      isPreview: false,
    });
    return data.user;
  }, []);

  const signOut = useCallback(async () => {
    const wasPreview = session?.isPreview;
    localStorage.removeItem(PREVIEW_STORAGE_KEY);
    accessTokenRef.current = null;
    setSession(null);
    if (!wasPreview) {
      try {
        await logoutRequest();
      } catch {
        // Cookie may already be cleared
      }
    }
  }, [session?.isPreview]);

  const previewAs = useCallback((role: UserRole) => {
    if (!import.meta.env.DEV) {
      console.warn('previewAs is disabled outside development builds');
      return;
    }
    const next: AuthSession = {
      user: previewUsers[role],
      accessToken: null,
      isPreview: true,
    };
    localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(next));
    accessTokenRef.current = null;
    setSession(next);
  }, []);

  const hasRole = useCallback(
    (...roles: UserRole[]) => Boolean(session && roles.includes(session.user.role)),
    [session],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      // Preview sessions are NOT authenticated
      isAuthenticated: Boolean(session && !session.isPreview && session.accessToken),
      isPreview: Boolean(session?.isPreview),
      login,
      register,
      signOut,
      previewAs,
      hasRole,
      getAccessToken: () => accessTokenRef.current,
    }),
    [session, login, register, signOut, previewAs, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

/** Optional helper for screens that need a verified server user. */
export async function fetchCurrentUser(): Promise<AuthUser> {
  return meRequest();
}
