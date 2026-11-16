import { ManagedPeoplePage } from '@/components/dashboard/ManagedPeoplePage';
import { DEMO_ADMINISTRATORS } from '@/data/demoPlatform';

export function AdministratorsPage() {
  return (
    <ManagedPeoplePage
      title="Administrator management"
      description="Create, update, suspend and govern Administrator accounts. Exclusive to SUPER_ADMIN."
      people={DEMO_ADMINISTRATORS}
      entityLabel="Administrator"
    />
  );
}
