import type { Program, ProgramWeekdayOverride } from '@/models/program';

/** Weekday numbers as the API uses them: 0 = Sunday … 6 = Saturday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Monday-first display order. */
export const WEEK_ORDER: Weekday[] = [1, 2, 3, 4, 5, 6, 0];

export interface TrainingDay {
  /** The weekday the routine lands on now, after any moves. */
  weekday: Weekday;
  /** The program's own weekday for it (differs when the day was moved). */
  originalWeekday: Weekday;
  /** Routine ids trained on this day, in week order (they can differ between weeks). */
  routineIds: string[];
}

function overrideMap(overrides: ProgramWeekdayOverride[] | null | undefined) {
  const m = new Map<number, number>();
  for (const o of overrides ?? []) m.set(o.from_weekday, o.to_weekday);
  return m;
}

/**
 * Every weekday the client trains on, once moves are applied. Mirrors the backend's
 * trainsOnEffectiveWeekday: a weekday counts if a routine lands on it in any week.
 */
export function trainingDays(
  program: Pick<Program, 'week_templates'>,
  overrides: ProgramWeekdayOverride[] | null | undefined,
): Map<Weekday, TrainingDay> {
  const map = overrideMap(overrides);
  const days = new Map<Weekday, TrainingDay>();
  const weeks = [...(program.week_templates ?? [])].sort((a, b) => a.week_index - b.week_index);
  for (const w of weeks) {
    for (const d of w.days) {
      if (d.slot_type !== 'routine' || !d.routine_id) continue;
      const weekday = (map.get(d.weekday) ?? d.weekday) as Weekday;
      const entry = days.get(weekday) ?? {
        weekday,
        originalWeekday: d.weekday as Weekday,
        routineIds: [],
      };
      if (!entry.routineIds.includes(d.routine_id)) entry.routineIds.push(d.routine_id);
      days.set(weekday, entry);
    }
  }
  return days;
}

/** A session as the preview needs it. */
export interface MovableSession {
  id: string;
  scheduledDate: string; // YYYY-MM-DD
  status: 'planned' | 'done' | 'missed';
}

export interface MovePreview {
  /** Sessions that will move, with their new dates, soonest first. */
  moves: { id: string; from: string; to: string }[];
  /** This week's session that stays put because its new day has already passed. */
  stays: string[];
  /** New dates that already hold another planned session (the API refuses these). */
  conflicts: string[];
}

function weekdayOf(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/**
 * What PATCH /move-day will do. Mirrors the backend: planned sessions from today on that
 * fall on `from` shift by (to − from) days within their own Sunday-to-Saturday week; a
 * session whose new date has already passed stays where it is.
 */
export function previewMove(
  sessions: MovableSession[],
  from: Weekday,
  to: Weekday,
  today: string,
): MovePreview {
  const delta = to - from;
  const moves: MovePreview['moves'] = [];
  const stays: string[] = [];
  for (const s of sessions) {
    if (s.status !== 'planned' || s.scheduledDate < today) continue;
    if (weekdayOf(s.scheduledDate) !== from) continue;
    const next = addDays(s.scheduledDate, delta);
    if (next < today) stays.push(s.scheduledDate);
    else moves.push({ id: s.id, from: s.scheduledDate, to: next });
  }
  moves.sort((a, b) => a.from.localeCompare(b.from));

  const movingIds = new Set(moves.map((m) => m.id));
  const taken = new Set(
    sessions
      .filter((s) => s.status === 'planned' && !movingIds.has(s.id))
      .map((s) => s.scheduledDate),
  );
  const conflicts = moves.filter((m) => taken.has(m.to)).map((m) => m.to);
  return { moves, stays, conflicts };
}
