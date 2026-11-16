import { TrendingUp } from 'lucide-react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { DonutChart, LineChart, ProgressRing } from '@/components/charts/SimpleCharts';
import { DEMO_ENROLLMENTS } from '@/data/demoLearning';

export function ProgressPage() {
  const avg = Math.round(
    DEMO_ENROLLMENTS.reduce((s, c) => s + c.progress, 0) / Math.max(DEMO_ENROLLMENTS.length, 1),
  );

  return (
    <DashboardPage
      title="Progress & Analytics"
      description="Track overall learning progress across enrolled courses."
      icon={TrendingUp}
    >
      <DemoBanner>Progress charts use demonstration enrolments — not live analytics.</DemoBanner>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm">
          <div className="flex justify-center">
            <ProgressRing percent={avg} size={140} color="#8B5CF6" label={`${avg}%`} />
          </div>
          <DonutChart
            segments={DEMO_ENROLLMENTS.map((c, i) => ({
              label: c.title.split(' ')[0],
              value: Math.max(c.progress, 1),
              color: ['#8B5CF6', '#2563EB', '#22D3EE'][i % 3],
            }))}
          />
        </div>
        <div className="rounded-2xl border border-navy/8 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-navy">Weekly activity</h3>
          <LineChart
            labels={['W1', 'W2', 'W3', 'W4']}
            values={[45, 58, 62, 74]}
            color="#7C3AED"
          />
        </div>
      </div>
    </DashboardPage>
  );
}
