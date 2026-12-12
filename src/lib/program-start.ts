import type { Program } from '@/models/program';

/** A planned session date (YYYY-MM-DD) and the routine on it. */
export interface PlannedDay {
  date: string;
  routineId: string;
}

function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function toISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(iso: string, days: number): string {
  const d = parseISO(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toISO(d);
}

/** The suggested start: today when it is a Monday, else the next Monday, so program weeks line up with calendar weeks. */
export function suggestStartDate(todayISO: string): string {
  const weekday = parseISO(todayISO).getUTCDay(); // 0 = Sunday
  const daysToMonday = (8 - weekday) % 7;
  return addDays(todayISO, daysToMonday);
}

/**
 * Every session a new assignment of `program` would get when started on `startISO`.
 * Mirrors the backend's BuildScheduledSessions: day d of the block uses week template
 * floor(d / 7) % templates, and the date's own weekday row (no overrides on a new assignment).
 */
export function planSessionDates(program: Program, startISO: string): PlannedDay[] {
  const weeks = [...program.week_templates].sort((a, b) => a.week_index - b.week_index);
  if (weeks.length === 0 || program.duration_weeks <= 0) return [];

  const planned: PlannedDay[] = [];
  for (let d = 0; d < program.duration_weeks * 7; d++) {
    const date = addDays(startISO, d);
    const weekday = parseISO(date).getUTCDay();
    const week = weeks[Math.floor(d / 7) % weeks.length];
    const day = week.days.find((row) => row.weekday === weekday);
    if (day?.slot_type === 'routine' && day.routine_id) {
      planned.push({ date, routineId: day.routine_id });
    }
  }
  return planned;
}

/** The sessions in the first seven days of the block. */
export function firstWeek(planned: PlannedDay[], startISO: string): PlannedDay[] {
  if (!startISO) return [];
  const end = addDays(startISO, 7);
  return planned.filter((p) => p.date < end);
}

/**
 * Maps each routine id in `source` to the routine id in the client's copy of it.
 *
 * Assigning a program copies every routine for the client under new ids, keeping the
 * week and weekday layout. Starting weights must be saved against the copy's ids, which
 * are the ones the client's sessions point at.
 */
export function mapCopiedRoutineIds(
  source: Pick<Program, 'week_templates'>,
  copy: Pick<Program, 'week_templates'>,
): Map<string, string> {
  const byDay = new Map<string, string>();
  for (const w of copy.week_templates ?? []) {
    for (const d of w.days) {
      if (d.routine_id) byDay.set(`${w.week_index}:${d.weekday}`, d.routine_id);
    }
  }
  const map = new Map<string, string>();
  for (const w of source.week_templates ?? []) {
    for (const d of w.days) {
      const copied = byDay.get(`${w.week_index}:${d.weekday}`);
      if (d.routine_id && copied && !map.has(d.routine_id)) map.set(d.routine_id, copied);
    }
  }
  return map;
}

/** One day of a program's first week, Monday first. `routineId` is null on a rest day. */
export interface PatternDay {
  weekday: number; // 0 = Sunday … 6 = Saturday
  routineId: string | null;
}

const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

/** The first week template as seven days, Monday to Sunday. */
export function weekPattern(program: Pick<Program, 'week_templates'>): PatternDay[] {
  const first = [...(program.week_templates ?? [])].sort((a, b) => a.week_index - b.week_index)[0];
  return MONDAY_FIRST.map((weekday) => {
    const day = first?.days.find((row) => row.weekday === weekday);
    return {
      weekday,
      routineId: day?.slot_type === 'routine' && day.routine_id ? day.routine_id : null,
    };
  });
}

/** How many training days the first week template has. */
export function workoutsPerWeek(program: Pick<Program, 'week_templates'>): number {
  return weekPattern(program).filter((d) => d.routineId).length;
}
