import { BarChart3 } from 'lucide-react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { LineChart } from '@/components/charts/SimpleCharts';

export function ReportsPage() {
  return (
    <DashboardPage
      title="Reports & Analytics"
      description="Teaching analytics for authorised courses."
      icon={BarChart3}
    >
      <DemoBanner>Analytics use demonstration samples until learning analytics APIs are connected.</DemoBanner>
      <div className="mt-4 rounded-2xl border border-navy/8 bg-white p-5 shadow-sm">
        <LineChart
          labels={['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar']}
          values={[40, 48, 52, 61, 70, 74]}
          color="#14B8A6"
        />
      </div>
    </DashboardPage>
  );
}
