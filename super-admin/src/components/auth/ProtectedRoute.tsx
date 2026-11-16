import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types';
import { roleHomePath } from '@/utils/roles';

interface ProtectedRouteProps {
  roles: UserRole[];
  children: React.ReactNode;
}

/**
 * Frontend route guard for UX and navigation.
 * Preview sessions may browse UI in DEV only; they are not real auth.
 * Backend must still enforce authorization on every protected API.
 */
export function ProtectedRoute({ roles, children }: ProtectedRouteProps) {
  const { isAuthenticated, isPreview, hasRole, session } = useAuth();
  const location = useLocation();

  const canBrowse = isAuthenticated || (import.meta.env.DEV && isPreview);

  if (!canBrowse) {
    return <Navigate to="/auth/login" replace state={{ from: location.pathname }} />;
  }

  if (!hasRole(...roles)) {
    const fallback = session ? roleHomePath(session.user.role) : '/';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
