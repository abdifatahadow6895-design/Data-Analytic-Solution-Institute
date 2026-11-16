import { ManagedPeoplePage } from '@/components/dashboard/ManagedPeoplePage';
import { DEMO_TEACHERS } from '@/data/demoPlatform';

export function TeachersPage() {
  return (
    <ManagedPeoplePage
      title="Teacher management"
      description="Platform-wide teacher account oversight from the Super Admin control plane."
      people={DEMO_TEACHERS}
      entityLabel="Teacher"
    />
  );
}
