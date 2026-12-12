import { apiDateToInputDate } from './date-utils';
import type { ScheduledSession, CalendarSession, CalendarSessionStatus } from '@/models/program';
import type { PrescriptionTargetType, Routine, Set } from '@/models/routine';

export { apiDateToInputDate };

/**
 * Returns today's date as YYYY-MM-DD in the given IANA timezone.
 * Falls back to UTC if the timezone string is null, empty, or unrecognized.
 */
export function getTodayInTimezone(tz: string | null | undefined): string {
  if (tz) {
    try {
      // en-CA locale produces YYYY-MM-DD — directly comparable to normalized scheduled_date
      return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());
    } catch {
      // Invalid or unrecognized TZ string — fall through to UTC
    }
  }
  return new Date().toISOString().split('T')[0];
}

/**
 * A YYYY-MM-DD date as a screen reader should say it, e.g. "Wednesday, November 18, 2026".
 * Formatted in UTC so the calendar date never shifts with the browser's timezone.
 */
export function spokenDate(iso: string, dateLocale: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(dateLocale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/**
 * Derives the display status of a scheduled session.
 * 'missed' = planned session whose scheduled_date has passed in the client's timezone.
 */
export function deriveSessionStatus(
  session: ScheduledSession,
  todayISO: string,
): CalendarSessionStatus {
  if (session.status === 'done') return 'done';
  const sessionDate = apiDateToInputDate(session.scheduled_date);
  // String comparison is correct for YYYY-MM-DD ISO dates
  return sessionDate < todayISO ? 'missed' : 'planned';
}

/**
 * Builds CalendarSession objects by joining sessions with routine titles and derived status.
 * Routines map: routine_id → Routine (from the sync'd routines list).
 */
export function buildCalendarSessions(
  sessions: ScheduledSession[],
  routines: Routine[],
  todayISO: string,
): CalendarSession[] {
  const routineMap = new Map(routines.map((r) => [r.id, r]));

  return sessions.map((session) => {
    const routine = routineMap.get(session.routine_id);
    return {
      id: session.id,
      scheduledDate: apiDateToInputDate(session.scheduled_date),
      status: deriveSessionStatus(session, todayISO),
      routineId: session.routine_id,
      routineTitle: routine?.title ?? '',
      notes: session.notes ?? null,
      loadModifierPercent: session.load_modifier_percent ?? null,
      isDeload: session.is_deload ?? false,
      assignmentId: session.assignment_id,
      completedWorkoutId: session.completed_workout_id,
    };
  });
}

/**
 * Groups CalendarSession[] by their scheduledDate (YYYY-MM-DD).
 */
export function groupSessionsByDate(sessions: CalendarSession[]): Map<string, CalendarSession[]> {
  const map = new Map<string, CalendarSession[]>();
  for (const session of sessions) {
    const existing = map.get(session.scheduledDate);
    if (existing) {
      existing.push(session);
    } else {
      map.set(session.scheduledDate, [session]);
    }
  }
  return map;
}

/**
 * Returns sessions whose scheduledDate >= today, sorted ascending.
 */
export function getUpcomingSessions(
  sessions: CalendarSession[],
  todayISO: string,
): CalendarSession[] {
  return sessions
    .filter((s) => s.scheduledDate >= todayISO)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
}

/**
 * Computes which "week of program" a given date falls in.
 * Returns 1-based week number, or null if date is before program start.
 */
export function getProgramWeek(scheduledDate: string, programStartDate: string): number | null {
  const start = new Date(programStartDate);
  const date = new Date(scheduledDate);
  if (date < start) return null;
  const diffMs = date.getTime() - start.getTime();
  return Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000)) + 1;
}

/**
 * Returns all YYYY-MM-DD dates that belong to the given month (year/month are 1-indexed).
 * Includes leading/trailing days from adjacent months to fill the 7-col grid.
 */
export function getCalendarGridDates(year: number, month: number): Date[] {
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);

  // Start grid on Monday (week starts Mon in prototype)
  const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0, Sun=6
  const gridStart = new Date(firstDay);
  gridStart.setDate(gridStart.getDate() - startOffset);

  // Always show 6 rows × 7 cols = 42 cells
  const dates: Date[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    dates.push(d);
    // Stop after we've covered the last day of the month and finished the week
    if (i >= 27 && d >= lastDay && d.getDay() === 0) break;
  }
  return dates;
}

export function formatISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * The weight (grams) a prescribed set is calculated from.
 *
 * - `percent_1rm`: the trainer's training max for this routine's exercise, else the
 *   client's estimated 1RM from their records.
 * - `fixed_weight`: the trainer's per-client weight (stored as a training max), else the
 *   routine's prescribed weight. The estimated 1RM is never used here: it is a max,
 *   not a working weight.
 */
export function resolveSetBaseGrams(
  targetType: PrescriptionTargetType | null | undefined,
  prescribedWeightGrams: number | null | undefined,
  trainingMaxGrams: number | null,
  estimated1RMGrams: number | null,
): number | null {
  if (targetType === 'percent_1rm') return trainingMaxGrams ?? estimated1RMGrams ?? null;
  if (targetType === 'fixed_weight') return trainingMaxGrams ?? prescribedWeightGrams ?? null;
  return null;
}

/** Adds whole days to a YYYY-MM-DD date (civil-date arithmetic, no timezone involved). */
export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** The Monday of the week containing `iso`. */
export function startOfWeekISO(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
  return addDaysISO(iso, -((weekday + 6) % 7));
}

export interface ProgramWeekSummary {
  /** Sessions dated Monday–Sunday of the current week. */
  thisWeekTotal: number;
  thisWeekDone: number;
  /** Missed sessions from the last `recentDays` days, newest first. */
  recentMissed: CalendarSession[];
  /** The first planned session dated today or later. */
  next: CalendarSession | null;
}

/** What a trainer needs at a glance about one client's program. */
export function summarizeProgramWeek(
  sessions: CalendarSession[],
  todayISO: string,
  recentDays = 14,
): ProgramWeekSummary {
  const weekStart = startOfWeekISO(todayISO);
  const weekEnd = addDaysISO(weekStart, 6);
  const recentFrom = addDaysISO(todayISO, -recentDays);

  const thisWeek = sessions.filter(
    (s) => s.scheduledDate >= weekStart && s.scheduledDate <= weekEnd,
  );
  const recentMissed = sessions
    .filter((s) => s.status === 'missed' && s.scheduledDate >= recentFrom)
    .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate));
  const next =
    sessions
      .filter((s) => s.status === 'planned' && s.scheduledDate >= todayISO)
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))[0] ?? null;

  return {
    thisWeekTotal: thisWeek.length,
    thisWeekDone: thisWeek.filter((s) => s.status === 'done').length,
    recentMissed,
    next,
  };
}

/**
 * The weight (grams) the client is meant to lift on a set, as the session sheet shows it:
 * a %1RM set is the percentage of its base, a fixed-weight set its base, a plain set its
 * own load. The week's load modifier (e.g. a deload) is applied. Null when there is no
 * weight to show (e.g. a %1RM set with no training max or record).
 */
export function plannedSetGrams(
  set: Pick<
    Set,
    | 'prescription_target_type'
    | 'prescribed_weight_in_grams'
    | 'prescribed_percent_1rm'
    | 'load_in_grams'
  >,
  trainingMaxGrams: number | null,
  estimated1RMGrams: number | null,
  loadModifierPercent: number | null,
): number | null {
  const base = resolveSetBaseGrams(
    set.prescription_target_type,
    set.prescribed_weight_in_grams,
    trainingMaxGrams,
    estimated1RMGrams,
  );
  let grams: number | null;
  if (set.prescription_target_type === 'percent_1rm') {
    grams =
      base != null && set.prescribed_percent_1rm != null
        ? (set.prescribed_percent_1rm / 100) * base
        : null;
  } else if (set.prescription_target_type === 'fixed_weight') {
    grams = base;
  } else {
    grams = set.load_in_grams ?? null;
  }
  if (grams == null) return null;
  if (loadModifierPercent) grams = grams * (1 + loadModifierPercent / 100);
  // A computed weight (a percentage, or a week's modifier) is rounded to a loadable step.
  const computed =
    set.prescription_target_type === 'percent_1rm' || (loadModifierPercent ?? 0) !== 0;
  return computed ? roundToLoadableGrams(grams) : Math.round(grams);
}

/** Smallest weight step a lifter can load (0.5 kg, with micro plates). */
export const LOADABLE_STEP_GRAMS = 500;

/** Rounds a computed weight to the nearest loadable step, e.g. 39.375 kg → 39.5 kg. */
export function roundToLoadableGrams(grams: number): number {
  return Math.round(grams / LOADABLE_STEP_GRAMS) * LOADABLE_STEP_GRAMS;
}

/** Grams as a kg number in the locale's style: "37,5" in Croatian, "37.5" in English. */
export function formatKg(grams: number, locale: string): string {
  return new Intl.NumberFormat(locale === 'hr' ? 'hr-HR' : 'en-US', {
    maximumFractionDigits: 2,
  }).format(grams / 1000);
}
