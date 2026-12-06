import { PageHeader } from '@/components/ui/PageHeader';

export function RolesPermissionsPage() {
  return (
    <div>
      <PageHeader title="Roles and permissions" description="Permission editing is not available." />
      <p className="text-sm text-white/70">
        The only roles are student, teacher, and super_admin. They are enforced by the API. There is no public way to create a Super Admin or to grant a role from this screen.
      </p>
    </div>
  );
}
