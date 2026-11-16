import { BarChart3 } from 'lucide-react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { BarChart } from '@/components/charts/SimpleCharts';

export function GradesPage() {
  return (
    <DashboardPage
      title="Grades & Progress"
      description="Grade submissions and review student progress for authorised courses."
      icon={BarChart3}
    >
      <DemoBanner>Progress chart uses demonstration values only.</DemoBanner>
      <div className="mt-4 rounded-2xl border border-navy/8 bg-white p-5 shadow-sm">
        <BarChart
          labels={['Fund.', 'SQL', 'Python', 'BI', 'Viz']}
          values={[72, 81, 65, 78, 70]}
          color="#2563EB"
          secondaryColor="#8B5CF6"
        />
      </div>
    </DashboardPage>
  );
}
