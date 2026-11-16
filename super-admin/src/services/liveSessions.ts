import api from '@/services/api';

export type MeetingPlatform = 'google_meet' | 'zoom' | 'microsoft_teams';
export type SessionPhase = 'upcoming' | 'live' | 'completed' | 'cancelled';

export interface LiveSessionDto {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  platform: MeetingPlatform;
  status: 'scheduled' | 'cancelled' | 'completed';
  phase: SessionPhase;
  meetingUrl?: string;
  course: { id: string; title: string; slug: string } | null;
  teacher: { id: string; fullName: string; email: string } | null;
  enrolledStudentCount?: number;
}

export interface LiveSessionFormOptions {
  courses: Array<{ id: string; title: string; slug: string; status: string }>;
  teachers: Array<{ id: string; fullName: string; email: string }>;
  platforms: Array<{ id: MeetingPlatform; label: string }>;
}

export interface LiveSessionInput {
  title: string;
  courseId: string;
  teacherId: string;
  description: string;
  startsAt: string;
  endsAt: string;
  platform: MeetingPlatform;
  meetingUrl: string;
}

export async function fetchLiveSessions(): Promise<LiveSessionDto[]> {
  const res = await api.get('/live-sessions');
  return (res.data?.data?.sessions as LiveSessionDto[]) ?? [];
}

export async function fetchLiveSessionFormOptions(): Promise<LiveSessionFormOptions> {
  const res = await api.get('/live-sessions/form-options');
  return res.data.data as LiveSessionFormOptions;
}

export async function createLiveSession(input: LiveSessionInput): Promise<LiveSessionDto> {
  const res = await api.post('/live-sessions', input);
  return res.data.data.session as LiveSessionDto;
}

export async function updateLiveSession(
  id: string,
  input: Partial<LiveSessionInput> & { status?: 'scheduled' | 'cancelled' | 'completed' },
): Promise<LiveSessionDto> {
  const res = await api.patch(`/live-sessions/${id}`, input);
  return res.data.data.session as LiveSessionDto;
}

export async function cancelLiveSession(id: string): Promise<LiveSessionDto> {
  const res = await api.post(`/live-sessions/${id}/cancel`);
  return res.data.data.session as LiveSessionDto;
}

export async function deleteLiveSession(id: string): Promise<void> {
  await api.delete(`/live-sessions/${id}`);
}

export async function createCourse(input: {
  title: string;
  slug?: string;
  description?: string;
}): Promise<{ id: string; title: string; slug: string }> {
  const res = await api.post('/live-sessions/meta/courses', input);
  return res.data.data.course;
}

export function platformLabel(platform: MeetingPlatform): string {
  switch (platform) {
    case 'google_meet':
      return 'Google Meet';
    case 'zoom':
      return 'Zoom';
    case 'microsoft_teams':
      return 'Microsoft Teams';
    default:
      return platform;
  }
}

export function formatSessionWindow(startsAt: string, endsAt: string): string {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const date = start.toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const startTime = start.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const endTime = end.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `${date} · ${startTime} – ${endTime}`;
}

/** Convert datetime-local value to ISO string. */
export function localInputToIso(value: string): string {
  return new Date(value).toISOString();
}

/** Convert ISO to datetime-local input value. */
export function isoToLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
