import { DashboardShell } from '@/components/layout/DashboardShell';
import { studentNav } from '@/utils/navigation/studentNav';

export function StudentLayout() {
  return (
    <DashboardShell
      role="student"
      variant="student"
      title="Student"
      sections={studentNav}
    />
  );
}
