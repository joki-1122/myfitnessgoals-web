import { describe, it, expect } from 'vitest';
import { previewMove, trainingDays, type MovableSession } from '../lib/move-day';
import type { Program, ProgramDay, WeekTemplate } from '../models/program';

const day = (weekday: number, routineId: string | null): ProgramDay => ({
  id: `${weekday}-${routineId}`,
  weekday,
  slot_type: routineId ? 'routine' : 'rest',
  routine_id: routineId,
});
const week = (index: number, days: ProgramDay[]): WeekTemplate => ({
  id: `w${index}`,
  week_index: index,
  days,
});
const program: Pick<Program, 'week_templates'> = {
  week_templates: [
    week(0, [day(1, 'push'), day(3, 'pull'), day(5, 'legs'), day(6, null)]),
    week(1, [day(1, 'push-b'), day(3, 'pull')]),
  ],
};

describe('trainingDays', () => {
  it('lists every weekday that trains in any week', () => {
    const days = trainingDays(program, []);
    expect([...days.keys()].sort()).toEqual([1, 3, 5]);
    expect(days.get(1)?.routineIds).toEqual(['push', 'push-b']);
  });

  it('applies moves and remembers the original day', () => {
    const days = trainingDays(program, [{ from_weekday: 5, to_weekday: 6 }]);
    expect(days.has(5)).toBe(false);
    expect(days.get(6)).toEqual({ weekday: 6, originalWeekday: 5, routineIds: ['legs'] });
  });
});

describe('previewMove', () => {
  // 2026-11-20 is a Friday.
  const today = '2026-11-20';
  const s = (id: string, date: string, status: MovableSession['status'] = 'planned') => ({
    id,
    scheduledDate: date,
    status,
  });

  it('moves upcoming planned sessions on that weekday, soonest first', () => {
    const sessions = [
      s('b', '2026-11-27'),
      s('a', '2026-11-20'),
      s('old', '2026-11-13', 'missed'),
      s('done', '2026-11-06', 'done'),
      s('mon', '2026-11-23'),
    ];
    expect(previewMove(sessions, 5, 6, today)).toEqual({
      moves: [
        { id: 'a', from: '2026-11-20', to: '2026-11-21' },
        { id: 'b', from: '2026-11-27', to: '2026-11-28' },
      ],
      stays: [],
      conflicts: [],
    });
  });

  it("keeps this week's session when its new day has already passed", () => {
    const p = previewMove([s('a', '2026-11-20'), s('b', '2026-11-27')], 5, 4, today);
    expect(p.stays).toEqual(['2026-11-20']);
    expect(p.moves).toEqual([{ id: 'b', from: '2026-11-27', to: '2026-11-26' }]);
  });

  it('moves within the Sunday-to-Saturday week, like the API', () => {
    const p = previewMove([s('a', '2026-11-28')], 6, 0, today);
    expect(p.moves).toEqual([{ id: 'a', from: '2026-11-28', to: '2026-11-22' }]);
  });

  it('reports a new date that already holds a planned session', () => {
    const p = previewMove([s('a', '2026-11-27'), s('x', '2026-11-28')], 5, 6, today);
    expect(p.conflicts).toEqual(['2026-11-28']);
  });
});
