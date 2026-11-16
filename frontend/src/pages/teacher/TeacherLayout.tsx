import { DashboardShell } from '@/components/layout/DashboardShell';
import { teacherNav } from '@/utils/navigation/teacherNav';

export function TeacherLayout() {
  return (
    <DashboardShell
      role="teacher"
      variant="teacher"
      title="Teacher"
      sections={teacherNav}
    />
  );
}
