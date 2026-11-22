import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';

const roles = [
  {
    role: 'SUPER_ADMIN',
    access:
      'Sole management authority — students, teachers, courses, pricing, payments, subscriptions, live sessions, branding, settings, monitoring and audit.',
  },
  {
    role: 'TEACHER',
    access: 'Assigned teaching activities — materials, lessons, live classes and academic tasks for permitted courses.',
  },
  {
    role: 'STUDENT',
    access: 'Own account and paid courses — enrolled content, subscriptions, live sessions and learning progress.',
  },
] as const;

export function RolesPermissionsPage() {
  return (
    <div>
      <PageHeader
        title="Role and permission management"
        description="Platform roles: Super Admin, Teacher and Student. There is no Admin role."
      />
      <DemoBanner>
        Coarse role model is enforced in backend JWT authorization. Fine-grained permission
        editing UI will arrive in a later milestone.
      </DemoBanner>
      <div className="space-y-3">
        {roles.map((item) => (
          <div
            key={item.role}
            className="flex flex-col gap-3 rounded-xl border border-navy/8 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <Badge variant="navy">{item.role}</Badge>
              <p className="mt-2 text-sm text-navy/65">{item.access}</p>
            </div>
            <button
              type="button"
              className="rounded-md border border-navy/15 px-3 py-2 text-xs font-semibold text-navy hover:bg-light-grey"
              onClick={() =>
                window.alert('Permission matrix editing is not implemented in this demonstration.')
              }
            >
              Edit permissions
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
