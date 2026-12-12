import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getTodayInTimezone,
  deriveSessionStatus,
  buildCalendarSessions,
  groupSessionsByDate,
  getUpcomingSessions,
  getProgramWeek,
  getCalendarGridDates,
  formatISO,
  resolveSetBaseGrams,
  plannedSetGrams,
  spokenDate,
  formatKg,
  roundToLoadableGrams,
  addDaysISO,
  startOfWeekISO,
  summarizeProgramWeek,
} from '../lib/calendar-utils';
import type { CalendarSession } from '../models/program';
import type { ScheduledSession } from '../models/program';
import type { Routine } from '../models/routine';

// Minimal ScheduledSession factory
function makeSession(overrides: Partial<ScheduledSession> = {}): ScheduledSession {
  return {
    id: 'session-1',
    assignment_id: 'assign-1',
    client_id: 'client-1',
    trainer_id: 'trainer-1',
    routine_id: 'routine-1',
    scheduled_date: '2025-06-15',
    status: 'planned',
    completed_workout_id: null,
    original_date: null,
    updated_at: '2025-06-01T00:00:00Z',
    deleted_at: null,
    ...overrides,
  };
}

// Minimal Routine factory
function makeRoutine(overrides: Partial<Routine> = {}): Routine {
  return {
    id: 'routine-1',
    title: 'Upper Body',
    exercises: [],
    deleted_at: null,
    updated_at: '2025-06-01T00:00:00Z',
    ...overrides,
  } as Routine;
}

// ── getTodayInTimezone ─────────────────────────────────────────────────────────

describe('getTodayInTimezone', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 2025-06-15 12:00 UTC
    vi.setSystemTime(new Date('2025-06-15T12:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('returns YYYY-MM-DD in the given IANA timezone', () => {
    // UTC+0 should be 2025-06-15
    expect(getTodayInTimezone('UTC')).toBe('2025-06-15');
  });

  it('adjusts for positive offset timezone (UTC+10 = next day by midnight)', () => {
    // At 12:00 UTC, UTC+14 would be 2025-06-16 (Pacific/Kiritimati)
    const result = getTodayInTimezone('Pacific/Kiritimati');
    expect(result).toBe('2025-06-16');
  });

  it('adjusts for negative offset timezone (UTC-12)', () => {
    // At 12:00 UTC, UTC-12 = 00:00 2025-06-15 still
    const result = getTodayInTimezone('Etc/GMT+12');
    expect(result).toBe('2025-06-15');
  });

  it('falls back to UTC on null timezone', () => {
    expect(getTodayInTimezone(null)).toBe('2025-06-15');
  });

  it('falls back to UTC on invalid timezone string', () => {
    expect(getTodayInTimezone('Not/ATimezone')).toBe('2025-06-15');
  });

  it('returns result in YYYY-MM-DD format', () => {
    const result = getTodayInTimezone('Europe/London');
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

// ── deriveSessionStatus ────────────────────────────────────────────────────────

describe('deriveSessionStatus', () => {
  it('returns done when session.status is done regardless of date', () => {
    const session = makeSession({ status: 'done', scheduled_date: '2020-01-01' });
    expect(deriveSessionStatus(session, '2025-06-15')).toBe('done');
  });

  it('returns missed when scheduled_date is before today', () => {
    const session = makeSession({ status: 'planned', scheduled_date: '2025-06-10' });
    expect(deriveSessionStatus(session, '2025-06-15')).toBe('missed');
  });

  it('returns planned when scheduled_date equals today', () => {
    const session = makeSession({ status: 'planned', scheduled_date: '2025-06-15' });
    expect(deriveSessionStatus(session, '2025-06-15')).toBe('planned');
  });

  it('returns planned when scheduled_date is in the future', () => {
    const session = makeSession({ status: 'planned', scheduled_date: '2025-06-20' });
    expect(deriveSessionStatus(session, '2025-06-15')).toBe('planned');
  });

  it('handles DD-MM-YYYY format from backend (converts before comparing)', () => {
    // backend returns 10-06-2025 = 2025-06-10 (past)
    const session = makeSession({ status: 'planned', scheduled_date: '10-06-2025' });
    expect(deriveSessionStatus(session, '2025-06-15')).toBe('missed');
  });
});

// ── buildCalendarSessions ──────────────────────────────────────────────────────

describe('buildCalendarSessions', () => {
  it('maps session to CalendarSession with routine title', () => {
    const sessions = [makeSession()];
    const routines = [makeRoutine()];
    const result = buildCalendarSessions(sessions, routines, '2025-06-15');

    expect(result).toHaveLength(1);
    expect(result[0].routineTitle).toBe('Upper Body');
    expect(result[0].routineId).toBe('routine-1');
    expect(result[0].scheduledDate).toBe('2025-06-15');
  });

  it('leaves routineTitle empty when routine is not found', () => {
    const sessions = [makeSession({ routine_id: 'missing-routine' })];
    const result = buildCalendarSessions(sessions, [], '2025-06-15');
    expect(result[0].routineTitle).toBe('');
  });

  it('derives missed status for past planned sessions', () => {
    const sessions = [makeSession({ scheduled_date: '2025-06-01' })];
    const result = buildCalendarSessions(sessions, [], '2025-06-15');
    expect(result[0].status).toBe('missed');
  });

  it('preserves done status', () => {
    const sessions = [makeSession({ status: 'done', scheduled_date: '2025-06-01' })];
    const result = buildCalendarSessions(sessions, [], '2025-06-15');
    expect(result[0].status).toBe('done');
  });

  it('passes completedWorkoutId through', () => {
    const sessions = [makeSession({ status: 'done', completed_workout_id: 'workout-99' })];
    const result = buildCalendarSessions(sessions, [], '2025-06-15');
    expect(result[0].completedWorkoutId).toBe('workout-99');
  });
});

// ── groupSessionsByDate ────────────────────────────────────────────────────────

describe('groupSessionsByDate', () => {
  it('groups multiple sessions on the same date', () => {
    const sessions = [
      {
        id: 's1',
        scheduledDate: '2025-06-15',
        status: 'planned' as const,
        routineId: 'r1',
        routineTitle: 'A',
        loadModifierPercent: null,
        isDeload: false,
        assignmentId: 'a1',
        completedWorkoutId: null,
      },
      {
        id: 's2',
        scheduledDate: '2025-06-15',
        status: 'planned' as const,
        routineId: 'r2',
        routineTitle: 'B',
        loadModifierPercent: null,
        isDeload: false,
        assignmentId: 'a1',
        completedWorkoutId: null,
      },
    ];
    const result = groupSessionsByDate(sessions);
    expect(result.get('2025-06-15')).toHaveLength(2);
  });

  it('puts sessions on different dates into separate keys', () => {
    const sessions = [
      {
        id: 's1',
        scheduledDate: '2025-06-15',
        status: 'planned' as const,
        routineId: 'r1',
        routineTitle: 'A',
        loadModifierPercent: null,
        isDeload: false,
        assignmentId: 'a1',
        completedWorkoutId: null,
      },
      {
        id: 's2',
        scheduledDate: '2025-06-16',
        status: 'planned' as const,
        routineId: 'r1',
        routineTitle: 'A',
        loadModifierPercent: null,
        isDeload: false,
        assignmentId: 'a1',
        completedWorkoutId: null,
      },
    ];
    const result = groupSessionsByDate(sessions);
    expect(result.size).toBe(2);
    expect(result.get('2025-06-15')).toHaveLength(1);
    expect(result.get('2025-06-16')).toHaveLength(1);
  });

  it('returns empty map for empty input', () => {
    expect(groupSessionsByDate([])).toEqual(new Map());
  });
});

// ── getUpcomingSessions ────────────────────────────────────────────────────────

describe('getUpcomingSessions', () => {
  const sessions = [
    {
      id: 's1',
      scheduledDate: '2025-06-10',
      status: 'missed' as const,
      routineId: 'r1',
      routineTitle: 'A',
      loadModifierPercent: null,
      isDeload: false,
      assignmentId: 'a1',
      completedWorkoutId: null,
    },
    {
      id: 's2',
      scheduledDate: '2025-06-15',
      status: 'planned' as const,
      routineId: 'r1',
      routineTitle: 'A',
      loadModifierPercent: null,
      isDeload: false,
      assignmentId: 'a1',
      completedWorkoutId: null,
    },
    {
      id: 's3',
      scheduledDate: '2025-06-20',
      status: 'planned' as const,
      routineId: 'r1',
      routineTitle: 'A',
      loadModifierPercent: null,
      isDeload: false,
      assignmentId: 'a1',
      completedWorkoutId: null,
    },
  ];

  it('includes today and future sessions', () => {
    const result = getUpcomingSessions(sessions, '2025-06-15');
    expect(result.map((s) => s.id)).toEqual(['s2', 's3']);
  });

  it('excludes past sessions', () => {
    const result = getUpcomingSessions(sessions, '2025-06-15');
    expect(result.find((s) => s.id === 's1')).toBeUndefined();
  });

  it('sorts ascending by scheduledDate', () => {
    const shuffled = [sessions[2], sessions[0], sessions[1]];
    const result = getUpcomingSessions(shuffled, '2025-06-15');
    expect(result[0].scheduledDate).toBe('2025-06-15');
    expect(result[1].scheduledDate).toBe('2025-06-20');
  });

  it('returns empty array when all sessions are in the past', () => {
    expect(getUpcomingSessions(sessions, '2025-12-31')).toHaveLength(0);
  });
});

// ── getProgramWeek ─────────────────────────────────────────────────────────────

describe('getProgramWeek', () => {
  it('returns 1 for the start date itself', () => {
    expect(getProgramWeek('2025-06-01', '2025-06-01')).toBe(1);
  });

  it('returns 1 for days 1–6 of the program', () => {
    expect(getProgramWeek('2025-06-07', '2025-06-01')).toBe(1);
  });

  it('returns 2 for day 7 of the program', () => {
    expect(getProgramWeek('2025-06-08', '2025-06-01')).toBe(2);
  });

  it('returns 4 for week 4', () => {
    // 3 full weeks = 21 days → day 22 is week 4
    expect(getProgramWeek('2025-06-22', '2025-06-01')).toBe(4);
  });

  it('returns null when scheduled date is before program start', () => {
    expect(getProgramWeek('2025-05-30', '2025-06-01')).toBeNull();
  });
});

// ── getCalendarGridDates ───────────────────────────────────────────────────────

describe('getCalendarGridDates', () => {
  it('first cell is a Monday on or before the 1st of the month', () => {
    const dates = getCalendarGridDates(2025, 6); // June 2025 starts on Sunday
    expect(dates[0].getDay()).toBe(1); // Monday
  });

  it('contains the first day of the month', () => {
    const dates = getCalendarGridDates(2025, 6);
    const isos = dates.map(formatISO);
    expect(isos).toContain('2025-06-01');
  });

  it('contains the last day of the month', () => {
    const dates = getCalendarGridDates(2025, 6);
    const isos = dates.map(formatISO);
    expect(isos).toContain('2025-06-30');
  });

  it('returns a multiple-of-7 count of cells', () => {
    const dates = getCalendarGridDates(2025, 6);
    expect(dates.length % 7).toBe(0);
  });

  it('handles February in a leap year', () => {
    const dates = getCalendarGridDates(2024, 2);
    const isos = dates.map(formatISO);
    expect(isos).toContain('2024-02-29');
  });
});

// ── formatISO ──────────────────────────────────────────────────────────────────

describe('formatISO', () => {
  it('formats a date as YYYY-MM-DD', () => {
    expect(formatISO(new Date(2025, 5, 15))).toBe('2025-06-15'); // month is 0-indexed
  });

  it('zero-pads month and day', () => {
    expect(formatISO(new Date(2025, 0, 5))).toBe('2025-01-05');
  });
});

describe('resolveSetBaseGrams', () => {
  it('uses the training max for a %1RM set, else the estimated 1RM', () => {
    expect(resolveSetBaseGrams('percent_1rm', null, 100_000, 90_000)).toBe(100_000);
    expect(resolveSetBaseGrams('percent_1rm', null, null, 90_000)).toBe(90_000);
    expect(resolveSetBaseGrams('percent_1rm', null, null, null)).toBeNull();
  });

  it("uses the trainer's per-client weight for a fixed set, else the prescribed weight", () => {
    expect(resolveSetBaseGrams('fixed_weight', 60_000, 70_000, 120_000)).toBe(70_000);
    expect(resolveSetBaseGrams('fixed_weight', 60_000, null, null)).toBe(60_000);
  });

  it("never shows the client's estimated 1RM as a fixed working weight", () => {
    expect(resolveSetBaseGrams('fixed_weight', 60_000, null, 120_000)).toBe(60_000);
    expect(resolveSetBaseGrams('fixed_weight', null, null, 120_000)).toBeNull();
  });

  it('has no base for rep-range or untargeted sets', () => {
    expect(resolveSetBaseGrams('rep_range', 60_000, 70_000, 120_000)).toBeNull();
    expect(resolveSetBaseGrams(null, 60_000, 70_000, 120_000)).toBeNull();
  });
});

describe('addDaysISO / startOfWeekISO', () => {
  it('adds days across month and year ends', () => {
    expect(addDaysISO('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDaysISO('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysISO('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('finds the Monday of the week, Sunday included', () => {
    expect(startOfWeekISO('2026-11-20')).toBe('2026-11-16'); // Friday
    expect(startOfWeekISO('2026-11-16')).toBe('2026-11-16'); // Monday
    expect(startOfWeekISO('2026-11-22')).toBe('2026-11-16'); // Sunday
  });
});

describe('summarizeProgramWeek', () => {
  const s = (id: string, date: string, status: CalendarSession['status']): CalendarSession => ({
    id,
    scheduledDate: date,
    status,
    routineId: 'r',
    routineTitle: 'Push',
    loadModifierPercent: null,
    isDeload: false,
    assignmentId: 'a',
    completedWorkoutId: status === 'done' ? `w-${id}` : null,
  });
  const sessions = [
    s('old-miss', '2026-10-30', 'missed'),
    s('miss-13', '2026-11-13', 'missed'),
    s('done-16', '2026-11-16', 'done'),
    s('miss-18', '2026-11-18', 'missed'),
    s('today', '2026-11-20', 'planned'),
    s('next-week', '2026-11-23', 'planned'),
  ];

  it("counts this week's sessions Monday to Sunday", () => {
    const sum = summarizeProgramWeek(sessions, '2026-11-20');
    expect(sum.thisWeekTotal).toBe(3);
    expect(sum.thisWeekDone).toBe(1);
  });

  it('lists recent misses newest first and drops old ones', () => {
    const sum = summarizeProgramWeek(sessions, '2026-11-20');
    expect(sum.recentMissed.map((x) => x.id)).toEqual(['miss-18', 'miss-13']);
  });

  it("treats today's planned session as next", () => {
    expect(summarizeProgramWeek(sessions, '2026-11-20').next?.id).toBe('today');
    expect(summarizeProgramWeek(sessions, '2026-11-21').next?.id).toBe('next-week');
    expect(summarizeProgramWeek(sessions, '2026-11-24').next).toBeNull();
  });
});

describe('plannedSetGrams', () => {
  const plain = {
    prescription_target_type: null,
    prescribed_weight_in_grams: null,
    prescribed_percent_1rm: null,
    load_in_grams: 80000,
  };
  const fixed = {
    prescription_target_type: 'fixed_weight' as const,
    prescribed_weight_in_grams: 40000,
    prescribed_percent_1rm: null,
    load_in_grams: 40000,
  };
  const pct = {
    prescription_target_type: 'percent_1rm' as const,
    prescribed_weight_in_grams: null,
    prescribed_percent_1rm: 80,
    load_in_grams: 0,
  };

  it('uses the set load for plain sets', () => {
    expect(plannedSetGrams(plain, 99000, null, null)).toBe(80000);
  });

  it('uses the training max over the prescribed weight for fixed-weight sets', () => {
    expect(plannedSetGrams(fixed, 47500, null, null)).toBe(47500);
    expect(plannedSetGrams(fixed, null, 120000, null)).toBe(40000);
  });

  it('takes the percentage of the training max, else the estimated 1RM', () => {
    expect(plannedSetGrams(pct, 92500, null, null)).toBe(74000);
    expect(plannedSetGrams(pct, null, 100000, null)).toBe(80000);
    expect(plannedSetGrams(pct, null, null, null)).toBeNull();
  });

  it("applies the week's load modifier", () => {
    expect(plannedSetGrams(plain, null, null, -20)).toBe(64000);
  });
});

describe('spokenDate', () => {
  it('spells out the weekday, day, month and year', () => {
    expect(spokenDate('2026-11-18', 'en-US')).toBe('Wednesday, November 18, 2026');
  });

  it('keeps the calendar date regardless of timezone', () => {
    expect(spokenDate('2026-01-01', 'en-US')).toBe('Thursday, January 1, 2026');
  });

  it('uses the given locale', () => {
    expect(spokenDate('2026-11-18', 'hr-HR')).toMatch(/srijeda/);
  });
});

describe('computed weights', () => {
  const pct = {
    prescription_target_type: 'percent_1rm' as const,
    prescribed_percent_1rm: 75,
    prescribed_weight_in_grams: null,
    load_in_grams: null,
  };
  const fixed = {
    prescription_target_type: 'fixed_weight' as const,
    prescribed_weight_in_grams: 40000,
    prescribed_percent_1rm: null,
    load_in_grams: null,
  };
  it('rounds a percentage of the training max to a loadable 0.5 kg step', () => {
    const pct75 = pct;
    expect(plannedSetGrams(pct75, 52500, null, null)).toBe(39500); // 39.375 kg
    expect(plannedSetGrams(pct75, 50000, null, -25)).toBe(28000); // 28.125 kg
  });

  it('keeps an exact fixed weight when no modifier applies', () => {
    expect(plannedSetGrams(fixed, 47500, null, null)).toBe(47500);
  });

  it('rounds to the nearest step', () => {
    expect(roundToLoadableGrams(37249)).toBe(37000);
    expect(roundToLoadableGrams(37250)).toBe(37500);
  });
});

describe('formatKg', () => {
  it('uses the decimal comma in Croatian and a point in English', () => {
    expect(formatKg(37500, 'hr')).toBe('37,5');
    expect(formatKg(37500, 'en')).toBe('37.5');
    expect(formatKg(60000, 'hr')).toBe('60');
  });
});
