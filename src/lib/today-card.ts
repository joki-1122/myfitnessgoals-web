import type { CalendarSession, ProgramAssignmentStatus } from '@/models/program';

/** Which version of the client Home "Today" card to show. */
export type TodayCardState =
  | { kind: 'today'; session: CalendarSession; missed: number }
  | { kind: 'next'; session: CalendarSession; missed: number }
  | { kind: 'pending' }
  | { kind: 'preparing' }
  | { kind: 'none' };

interface TodayCardInput {
  /** The current assignment's status, or null when the client has none. */
  status: ProgramAssignmentStatus | null;
  /** The current assignment's sessions. */
  sessions: CalendarSession[];
  today: string; // YYYY-MM-DD
  /** Whether the client has an active contract with a coach. */
  hasCoach: boolean;
}

/**
 * Today's planned session first, else the next one. A program waiting for a start date
 * asks the client to pick one; with a coach but no program the coach is "preparing".
 */
export function pickTodayCard({
  status,
  sessions,
  today,
  hasCoach,
}: TodayCardInput): TodayCardState {
  if (status === 'pending_selection') return { kind: 'pending' };
  if (status !== 'active') return hasCoach ? { kind: 'preparing' } : { kind: 'none' };

  const missed = sessions.filter((s) => s.status === 'missed').length;
  const upcoming = sessions
    .filter((s) => s.status === 'planned' && s.scheduledDate >= today)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));

  const first = upcoming[0];
  if (!first) return { kind: 'none' };
  return first.scheduledDate === today
    ? { kind: 'today', session: first, missed }
    : { kind: 'next', session: first, missed };
}
