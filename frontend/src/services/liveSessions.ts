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
  canJoin?: boolean;
  accessReason?: string;
  enrolledStudentCount?: number;
}

export async function fetchLiveSessions(): Promise<LiveSessionDto[]> {
  const res = await api.get('/live-sessions');
  return (res.data?.data?.sessions as LiveSessionDto[]) ?? [];
}

export async function joinLiveSession(id: string): Promise<{ meetingUrl: string }> {
  const res = await api.post(`/live-sessions/${id}/join`);
  return {
    meetingUrl: res.data?.data?.meetingUrl as string,
  };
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
