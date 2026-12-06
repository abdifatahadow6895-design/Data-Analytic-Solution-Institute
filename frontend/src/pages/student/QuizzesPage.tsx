import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import { fetchStudentBillingDashboard } from '@/services/billing';
import { attemptQuiz, fetchQuizzes, type QuizDto } from '@/services/learning';

export function QuizzesPage() {
  const [rows, setRows] = useState<QuizDto[]>([]);
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const dash = await fetchStudentBillingDashboard();
        const open = dash.courses.filter((item) => item.access.allowed);
        const lists = await Promise.all(open.map((item) => fetchQuizzes(item.course.id)));
        setRows(lists.flat());
        if (open.length === 0) setMessage('Quizzes stay locked until course access is active.');
      } catch (err) {
        setMessage(isAxiosError(err) ? (err.response?.data?.message as string) : 'Could not load quizzes');
      }
    })();
  }, []);

  return (
    <div>
      <PageHeader title="Quizzes" description="Answers are marked on the server. Correct options are not sent to the browser." />
      {message ? <p className="mb-4 text-sm text-amber-800">{message}</p> : null}
      <ul className="space-y-4">
        {rows.map((quiz) => (
          <li key={quiz.id} className="rounded-xl border border-navy/8 bg-white p-4">
            <p className="font-semibold text-navy">{quiz.title}</p>
            <p className="text-xs text-navy/45">Pass mark {quiz.passingScore}</p>
            {quiz.questions.map((question, index) => (
              <label key={question.prompt} className="mt-3 block text-sm text-navy">
                {question.prompt}
                <select
                  className="mt-1 w-full rounded-md border border-navy/15 p-2"
                  value={answers[quiz.id]?.[index] ?? ''}
                  onChange={(e) =>
                    setAnswers((prev) => {
                      const next = [...(prev[quiz.id] ?? [])];
                      next[index] = Number(e.target.value);
                      return { ...prev, [quiz.id]: next };
                    })
                  }
                >
                  <option value="">Choose</option>
                  {question.options.map((option, optionIndex) => (
                    <option key={option} value={optionIndex}>{option}</option>
                  ))}
                </select>
              </label>
            ))}
            <button
              type="button"
              className="mt-3 rounded-md bg-navy px-3 py-2 text-xs font-semibold text-white"
              onClick={() =>
                void attemptQuiz(quiz.id, answers[quiz.id] ?? []).then((result) =>
                  setMessage(result.passed ? `Passed ${result.score}/${result.maxScore}` : `Score ${result.score}/${result.maxScore}`),
                )
              }
            >
              Submit attempt
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
