import { describe, it, expect } from 'vitest';
import { pickTodayCard } from '../lib/today-card';
import type { CalendarSession } from '../models/program';

const s = (id: string, date: string, status: CalendarSession['status']): CalendarSession => ({
  id,
  scheduledDate: date,
  status,
  routineId: 'r',
  routineTitle: 'Push',
  loadModifierPercent: null,
  isDeload: false,
  assignmentId: 'a',
  completedWorkoutId: null,
});

const today = '2026-11-21';

describe('pickTodayCard', () => {
  it("shows today's planned session, with the missed count", () => {
    const sessions = [
      s('m', '2026-11-18', 'missed'),
      s('t', today, 'planned'),
      s('n', '2026-11-23', 'planned'),
    ];
    expect(pickTodayCard({ status: 'active', sessions, today, hasCoach: true })).toEqual({
      kind: 'today',
      session: sessions[1],
      missed: 1,
    });
  });

  it('shows the next session on a rest day, or once today is done', () => {
    const sessions = [
      s('t', today, 'done'),
      s('n', '2026-11-25', 'planned'),
      s('l', '2026-11-23', 'planned'),
    ];
    const card = pickTodayCard({ status: 'active', sessions, today, hasCoach: true });
    expect(card).toMatchObject({ kind: 'next', missed: 0 });
    expect(card.kind === 'next' && card.session.id).toBe('l');
  });

  it('asks for a start date while the program is waiting for one', () => {
    expect(
      pickTodayCard({ status: 'pending_selection', sessions: [], today, hasCoach: true }),
    ).toEqual({
      kind: 'pending',
    });
  });

  it('says the coach is preparing a plan only when there is a coach', () => {
    expect(pickTodayCard({ status: null, sessions: [], today, hasCoach: true }).kind).toBe(
      'preparing',
    );
    expect(pickTodayCard({ status: null, sessions: [], today, hasCoach: false }).kind).toBe('none');
  });

  it('shows nothing when an active program has no sessions left', () => {
    const sessions = [s('d', '2026-11-16', 'done')];
    expect(pickTodayCard({ status: 'active', sessions, today, hasCoach: true }).kind).toBe('none');
  });
});
