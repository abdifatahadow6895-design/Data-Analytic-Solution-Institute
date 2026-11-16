import { ClipboardCheck } from 'lucide-react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { Badge } from '@/components/ui/Badge';

export function QuizzesPage() {
  return (
    <DashboardPage
      title="Quizzes & Exams"
      description="Create quizzes, view submissions and track examination deadlines."
      icon={ClipboardCheck}
    >
      <DemoBanner>Quiz authoring UI is prepared; backend quiz modules are not connected yet.</DemoBanner>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="rounded-md bg-navy px-4 py-2 text-xs font-semibold text-white">
          Create Quiz (pending API)
        </button>
        <Badge variant="warning">Submissions unavailable</Badge>
      </div>
    </DashboardPage>
  );
}
