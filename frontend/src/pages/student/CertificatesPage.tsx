import { Award } from 'lucide-react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';
import { EducationalIllustration } from '@/components/branding/EducationalIllustration';

export function CertificatesPage() {
  return (
    <DashboardPage
      title="Certificates"
      description="Course completion certificates appear here when issuance is enabled."
      icon={Award}
    >
      <DemoBanner>
        No certificates have been issued. This page will list verified credentials once completion
        APIs are live.
      </DemoBanner>
      <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-violet/30 bg-white p-10 text-center shadow-sm">
        <EducationalIllustration scene="certificate" className="h-28 w-auto" />
        <Badge variant="warning">Not issued yet</Badge>
        <p className="mt-3 max-w-md text-sm text-navy/55">
          Complete enrolled programmes to earn certificates. Empty state shown until real awards exist.
        </p>
      </div>
    </DashboardPage>
  );
}
