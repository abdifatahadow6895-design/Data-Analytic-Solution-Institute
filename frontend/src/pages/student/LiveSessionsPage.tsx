import { useCallback, useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { Radio, Video } from 'lucide-react';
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
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLiveSessions();
      setSessions(data);
    } catch (err) {
      const message = isAxiosError(err)
        ? (err.response?.data?.message as string | undefined) || 'Failed to load live sessions'
        : 'Failed to load live sessions';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const grouped = useMemo(() => {
    const live = sessions.filter((s) => s.phase === 'live');
    const upcoming = sessions.filter((s) => s.phase === 'upcoming');
    const completed = sessions.filter((s) => s.phase === 'completed');
    return { live, upcoming, completed };
  }, [sessions]);

  async function handleJoin(session: LiveSessionDto) {
    setJoiningId(session.id);
    setActionMessage(null);
    try {
      const { meetingUrl } = await joinLiveSession(session.id);
      window.open(meetingUrl, '_blank', 'noopener,noreferrer');
      setActionMessage('Meeting opened in a new tab.');
    } catch (err) {
      const message = isAxiosError(err)
        ? (err.response?.data?.message as string | undefined) || 'Unable to join this session'
        : 'Unable to join this session';
      setActionMessage(message);
    } finally {
      setJoiningId(null);
    }
  }

  function renderList(title: string, items: LiveSessionDto[], empty: string) {
    return (
      <section className="mt-6">
        <div className="mb-3 flex items-center gap-2">
          <Radio className="h-4 w-4 text-violet" aria-hidden />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-navy/70">{title}</h2>
          <span className="text-xs text-navy/40">({items.length})</span>
        </div>
        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-navy/15 bg-white/60 px-4 py-6 text-sm text-navy/50">
            {empty}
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
                    <p className="mt-1 text-sm text-navy/55">
                      {session.course?.title ?? 'Course'} · {session.teacher?.fullName ?? 'Teacher'}
                    </p>
                    <p className="mt-1 text-xs text-navy/70">
                      {formatSessionWindow(session.startsAt, session.endsAt)} ·{' '}
                      {platformLabel(session.platform)}
                    </p>
                    {session.accessReason ? (
                      <p className="mt-2 text-xs text-amber-700">{session.accessReason}</p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    disabled={!session.canJoin || joiningId === session.id}
                    onClick={() => void handleJoin(session)}
                    className="rounded-md bg-gradient-to-r from-violet to-royal px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {joiningId === session.id ? 'Opening…' : 'Join Live Session'}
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
      description="Join upcoming and live classes for courses you are enrolled in with an active subscription."
      icon={Video}
    >
      {actionMessage ? (
        <p className="mb-3 rounded-lg border border-navy/10 bg-white px-3 py-2 text-sm text-navy/70">
          {actionMessage}
        </p>
      ) : null}
      {loading ? (
        <p className="text-sm text-navy/55">Loading live sessions…</p>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button type="button" className="ml-3 underline" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : (
        <>
          {renderList('Live now', grouped.live, 'No sessions are live right now.')}
          {renderList('Upcoming', grouped.upcoming, 'No upcoming sessions for your enrolled courses.')}
          {renderList('Completed', grouped.completed, 'No completed sessions yet.')}
        </>
      )}
    </DashboardPage>
  );
}
