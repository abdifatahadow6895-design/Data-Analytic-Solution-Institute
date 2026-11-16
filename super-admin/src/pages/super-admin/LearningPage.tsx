import { Activity } from 'lucide-react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { LineChart } from '@/components/charts/SimpleCharts';
import { DEMO_ENROLLMENT_TREND } from '@/data/demoLearning';

export function LearningPage() {
  return (
    <DashboardPage
      title="Learning"
      description="Platform learning activity overview."
      icon={Activity}
    >
      <DemoBanner tone="dark">Learning analytics chart uses demonstration trend data.</DemoBanner>
      <div className="mt-4 rounded-xl border border-white/10 bg-[#0f172a] p-5">
        <LineChart
          labels={DEMO_ENROLLMENT_TREND.labels}
          values={DEMO_ENROLLMENT_TREND.values}
          color="#22D3EE"
          dark
        />
      </div>
    </DashboardPage>
  );
}
