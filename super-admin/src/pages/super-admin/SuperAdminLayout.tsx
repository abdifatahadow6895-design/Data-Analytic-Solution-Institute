import { useMemo } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import { filterManagementNav } from '@/utils/navigation/superAdminNav';

/**
 * Single management application shell for Super Admin and Admin roles.
 * Elevated nav items (Roles, System Management) remain Super Admin only.
 */
export function SuperAdminLayout() {
  const { session } = useAuth();
  const role = session?.user.role === 'admin' ? 'admin' : 'super_admin';
  const sections = useMemo(() => filterManagementNav(role), [role]);

  return (
    <DashboardShell
      role={role}
      variant="super_admin"
      title={role === 'admin' ? 'Admin' : 'Super Admin'}
      sections={sections}
    />
  );
}
