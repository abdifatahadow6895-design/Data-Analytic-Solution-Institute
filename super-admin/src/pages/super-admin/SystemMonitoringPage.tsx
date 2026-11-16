import { PageHeader } from '@/components/ui/PageHeader';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';

const services = [
  { name: 'API process', status: 'healthy', detail: 'Express health endpoint available when backend is running' },
  { name: 'MongoDB', status: 'check config', detail: 'Requires credentialed MONGODB_URI (Atlas or authenticated local)' },
  { name: 'JWT auth', status: 'healthy', detail: 'Access + refresh token flow implemented' },
  { name: 'M-Pesa gateway', status: 'not connected', detail: 'Integration not enabled for this demonstration' },
  { name: 'Google Meet', status: 'not connected', detail: 'Scheduling integration not enabled yet' },
] as const;

export function SystemMonitoringPage() {
  return (
    <div>
      <PageHeader
        title="System monitoring"
        description="Service health, uptime signals and infrastructure monitoring."
      />
      <DemoBanner>
        Monitoring cards reflect current platform readiness. Values are not scraped from an
        external APM provider.
      </DemoBanner>
      <div className="grid gap-4 md:grid-cols-2">
        {services.map((service) => (
          <div key={service.name} className="rounded-xl border border-navy/8 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-navy">{service.name}</h2>
              <Badge variant={service.status === 'healthy' ? 'teal' : 'warning'}>
                {service.status}
              </Badge>
            </div>
            <p className="mt-3 text-sm text-navy/60">{service.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
