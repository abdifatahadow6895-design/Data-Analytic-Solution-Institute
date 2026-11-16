import { ManagedPeoplePage } from '@/components/dashboard/ManagedPeoplePage';
import { DEMO_STUDENTS } from '@/data/demoPlatform';

export function StudentsPage() {
  return (
    <ManagedPeoplePage
      title="Student management"
      description="Institute-wide student account oversight and lifecycle controls."
      people={DEMO_STUDENTS}
      entityLabel="Student"
    />
  );
}
