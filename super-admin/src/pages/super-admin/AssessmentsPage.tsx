import { useEffect, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/ui/PageHeader';
import api from '@/services/api';
import { fetchAdminCourses, type AdminCourseDto } from '@/services/billing';

export function AssessmentsPage() {
  const [courses, setCourses] = useState<AdminCourseDto[]>([]);
  const [courseId, setCourseId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [assignmentTitle, setAssignmentTitle] = useState('');
  const [deadline, setDeadline] = useState('');
  const [quizTitle, setQuizTitle] = useState('');

  useEffect(() => {
    void fetchAdminCourses().then((list) => {
      setCourses(list);
      if (list[0]) setCourseId(list[0].id);
    });
  }, []);

  function showError(err: unknown) {
    setMessage(isAxiosError(err) ? (err.response?.data?.message as string) : 'Request failed');
  }

  async function createAssignment(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post('/learning/assignments', {
        courseId,
        title: assignmentTitle,
        deadline: new Date(deadline).toISOString(),
        maxMarks: 100,
      });
      setMessage('Assignment published to students with access.');
      setAssignmentTitle('');
    } catch (err) {
      showError(err);
    }
  }

  async function createQuiz(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post('/learning/quizzes', {
        courseId,
        title: quizTitle,
        passingScore: 1,
        questions: [
          {
            prompt: 'Confirm you completed the course activity.',
            options: ['No', 'Yes'],
            correctIndex: 1,
            marks: 1,
          },
        ],
      });
      setMessage('Quiz published. Correct answers stay on the server.');
      setQuizTitle('');
    } catch (err) {
      showError(err);
    }
  }

  async function issueCertificate(event: FormEvent) {
    event.preventDefault();
    try {
      const res = await api.post('/learning/certificates', { courseId, studentId });
      setMessage(`Certificate verification ID ${res.data.data.certificate.verificationCode}`);
    } catch (err) {
      showError(err);
    }
  }

  return (
    <div>
      <PageHeader
        title="Assignments, quizzes and certificates"
        description="Creates real course records. A certificate is issued only when the student already meets the completion rules."
      />
      {message ? <p className="mb-3 text-sm text-emerald-300">{message}</p> : null}
      <label className="mb-4 block text-xs text-white/60">
        Course
        <select
          className="mt-1 w-full max-w-sm rounded-md border border-white/15 bg-[#0f172a] px-2 py-2 text-sm text-white"
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
        >
          {courses.map((course) => (
            <option key={course.id} value={course.id}>{course.title}</option>
          ))}
        </select>
      </label>
      <form onSubmit={(e) => void createAssignment(e)} className="mb-6 grid max-w-lg gap-2">
        <p className="text-sm font-semibold text-white">Assignment</p>
        <input className="rounded-md border border-white/15 bg-[#0f172a] px-2 py-2 text-sm text-white" placeholder="Title" value={assignmentTitle} onChange={(e) => setAssignmentTitle(e.target.value)} required />
        <input type="datetime-local" className="rounded-md border border-white/15 bg-[#0f172a] px-2 py-2 text-sm text-white" value={deadline} onChange={(e) => setDeadline(e.target.value)} required />
        <button type="submit" className="rounded-md bg-royal px-3 py-2 text-sm font-semibold text-white">Publish assignment</button>
      </form>
      <form onSubmit={(e) => void createQuiz(e)} className="mb-6 grid max-w-lg gap-2">
        <p className="text-sm font-semibold text-white">Quiz</p>
        <input className="rounded-md border border-white/15 bg-[#0f172a] px-2 py-2 text-sm text-white" placeholder="Title" value={quizTitle} onChange={(e) => setQuizTitle(e.target.value)} required />
        <button type="submit" className="rounded-md bg-royal px-3 py-2 text-sm font-semibold text-white">Publish quiz</button>
      </form>
      <form onSubmit={(e) => void issueCertificate(e)} className="grid max-w-lg gap-2">
        <p className="text-sm font-semibold text-white">Certificate</p>
        <input className="rounded-md border border-white/15 bg-[#0f172a] px-2 py-2 text-sm text-white" placeholder="Student ID" value={studentId} onChange={(e) => setStudentId(e.target.value)} required />
        <button type="submit" className="rounded-md bg-royal px-3 py-2 text-sm font-semibold text-white">Issue if eligible</button>
      </form>
    </div>
  );
}