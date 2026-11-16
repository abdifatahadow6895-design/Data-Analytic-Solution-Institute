import { useCallback, useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { Users, Video } from 'lucide-react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { Badge } from '@/components/ui/Badge';
import {
  fetchLiveSessions,
  formatSessionWindow,
  joinLiveSession,
  platformLabel,
  type LiveSessionDto,
  type SessionPhase,
} from '@/services/liveSessions';

function phaseBadge(phase: SessionPhase) {
  if (phase === 'live') return <Badge variant="teal">Live now</Badge>;
  if (phase === 'upcoming') return <Badge variant="navy">Upcoming</Badge>;
  if (phase === 'cancelled') return <Badge variant="warning">Cancelled</Badge>;
  return <Badge variant="muted">Completed</Badge>;
}

export function LiveSessionsPage() {
  const [sessions, setSessions] = useState<LiveSessionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setSessions(await fetchLiveSessions());
    } catch (err) {
      setError(
        isAxiosError(err)
          ? (err.response?.data?.message as string | undefined) || 'Failed to load sessions'
          : 'Failed to load sessions',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const { upcoming, live, past } = useMemo(() => {
    return {
      live: sessions.filter((s) => s.phase === 'live'),
      upcoming: sessions.filter((s) => s.phase === 'upcoming'),
      past: sessions.filter((s) => s.phase === 'completed' || s.phase === 'cancelled'),
    };
  }, [sessions]);

  async function handleOpenMeeting(session: LiveSessionDto) {
    setJoiningId(session.id);
    setMessage(null);
    try {
      if (session.phase === 'live' || session.phase === 'upcoming') {
        const { meetingUrl } = await joinLiveSession(session.id);
        window.open(meetingUrl, '_blank', 'noopener,noreferrer');
      } else if (session.meetingUrl) {
        window.open(session.meetingUrl, '_blank', 'noopener,noreferrer');
      } else {
        setMessage('Meeting link is not available for this session.');
      }
    } catch (err) {
      if (session.meetingUrl) {
        window.open(session.meetingUrl, '_blank', 'noopener,noreferrer');
      } else {
        setMessage(
          isAxiosError(err)
            ? (err.response?.data?.message as string | undefined) || 'Unable to open meeting'
            : 'Unable to open meeting',
        );
      }
    } finally {
      setJoiningId(null);
    }
  }

  function renderGroup(label: string, items: LiveSessionDto[]) {
    return (
      <section className="mt-6">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-navy/70">
          {label} ({items.length})
        </h2>
        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-navy/15 px-4 py-5 text-sm text-navy/50">
            No sessions in this group.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((session) => (
              <li
                key={session.id}
                className="rounded-xl border border-navy/8 bg-white px-4 py-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-navy">{session.title}</p>
                      {phaseBadge(session.phase)}
                    </div>
                    <p className="mt-1 text-sm text-navy/55">{session.course?.title}</p>
                    <p className="mt-1 text-xs text-navy/70">
                      {formatSessionWindow(session.startsAt, session.endsAt)} ·{' '}
                      {platformLabel(session.platform)}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1 text-xs text-navy/55">
                      <Users className="h-3.5 w-3.5" aria-hidden />
                      {session.enrolledStudentCount ?? 0} enrolled students
                    </p>
                    <p className="mt-2 max-w-2xl text-sm text-navy/65">{session.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={joiningId === session.id || session.phase === 'cancelled'}
                    onClick={() => void handleOpenMeeting(session)}
                    className="rounded-md bg-gradient-to-r from-violet to-royal px-4 py-2 text-xs font-semibold text-white disabled:opacity-45"
                  >
                    {joiningId === session.id ? 'Opening…' : 'Open meeting link'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  return (
    <DashboardPage
      title="Live Sessions"
      description="Sessions assigned to you — review course details, enrolment counts, and meeting links."
      icon={Video}
    >
      {message ? (
        <p className="mb-3 rounded-lg border border-navy/10 bg-white px-3 py-2 text-sm text-navy/70">
          {message}
        </p>
      ) : null}
      {loading ? (
        <p className="text-sm text-navy/55">Loading your sessions…</p>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button type="button" className="ml-3 underline" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : (
        <>
          {renderGroup('Live now', live)}
          {renderGroup('Upcoming', upcoming)}
          {renderGroup('Completed & cancelled', past)}
        </>
      )}
    </DashboardPage>
  );
}
