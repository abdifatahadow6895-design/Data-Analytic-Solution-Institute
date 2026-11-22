import { useMemo } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import { filterManagementNav } from '@/utils/navigation/superAdminNav';

export function SuperAdminLayout() {
  const { session } = useAuth();
  const role = session?.user.role ?? 'super_admin';
  const sections = useMemo(() => filterManagementNav(role), [role]);

  return (
    <DashboardShell
      role={role}
      sections={sections}
      title="Super Admin"
      variant="super_admin"
    />
  );
}
