import api from '@/services/api';

export interface MaterialDto {
  id: string;
  courseId: string;
  lessonId?: string;
  title: string;
  description: string;
  topic: string;
  originalName: string;
  sizeBytes: number;
  isPublished: boolean;
  uploadedAt: string;
}

export interface AssignmentDto {
  id: string;
  courseId: string;
  title: string;
  description: string;
  deadline: string;
  maxMarks: number;
}

export interface QuizDto {
  id: string;
  title: string;
  passingScore: number;
  questions: Array<{ prompt: string; options: string[]; marks: number }>;
}

export interface ProgressDto {
  courseId: string;
  lessons: number;
  lessonsCompleted: number;
  assignments: number;
  assignmentsSubmitted: number;
  quizzes: number;
  quizzesPassed: number;
}

export async function fetchMaterials(courseId: string) {
  const res = await api.get('/learning/materials', { params: { courseId } });
  return (res.data.data.materials as MaterialDto[]) ?? [];
}

export async function fetchAssignments(courseId: string) {
  const res = await api.get('/learning/assignments', { params: { courseId } });
  return (res.data.data.assignments as AssignmentDto[]) ?? [];
}

export async function submitAssignment(id: string, text: string) {
  const res = await api.post(`/learning/assignments/${id}/submit`, { text });
  return res.data.data.submission;
}

export async function fetchQuizzes(courseId: string) {
  const res = await api.get('/learning/quizzes', { params: { courseId } });
  return (res.data.data.quizzes as QuizDto[]) ?? [];
}

export async function attemptQuiz(id: string, answers: number[]) {
  const res = await api.post(`/learning/quizzes/${id}/attempt`, { answers });
  return res.data.data as { score: number; maxScore: number; passed: boolean };
}

export async function fetchProgress(courseId: string) {
  const res = await api.get('/learning/progress', { params: { courseId } });
  return res.data.data.progress as ProgressDto;
}

export async function completeLesson(lessonId: string) {
  const res = await api.post(`/learning/lessons/${lessonId}/complete`);
  return res.data.data.progress as ProgressDto;
}

export async function fetchMyCertificates() {
  const res = await api.get('/learning/certificates/mine');
  return (res.data.data.certificates as Array<{ id: string; verificationCode: string; issuedAt: string; course: string }>) ?? [];
}

export async function fetchNotifications() {
  const res = await api.get('/notifications');
  return (res.data.data.notifications as Array<{ id: string; title: string; body: string; createdAt: string; kind: string }>) ?? [];
}

