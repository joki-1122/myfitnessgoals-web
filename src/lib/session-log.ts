import type { SetType } from '@/constants/enums';
import type { CreateExercise, Routine } from '@/models/routine';
import { plannedSetGrams } from './calendar-utils';

/** One set as the client logs it: inputs are strings so they can be edited freely. */
export interface LogSetDraft {
  type: SetType;
  reps: string;
  /** kg, accepts a decimal comma. Empty when the set has no weight. */
  kg: string;
  /** For timed sets. Empty otherwise. */
  seconds: string;
  /** Which inputs the set shows. */
  hasWeight: boolean;
  isTimed: boolean;
  rpe: number | null;
  distanceMm: number | null;
}

export interface LogExerciseDraft {
  title: string;
  notes: string;
  restSeconds: number | null;
  exerciseTemplateId: string;
  sets: LogSetDraft[];
}

/** kg for an input: "37,5" in Croatian, "37.5" in English (parsing accepts both). */
const kgString = (grams: number, locale: string) => {
  const s = String(Math.round(grams / 10) / 100);
  return locale === 'hr' ? s.replace('.', ',') : s;
};

/**
 * The session's planned sets, ready to edit: reps from the prescription, the planned weight
 * (training max, %1RM and the week's modifier applied, same as the sheet shows) and durations.
 */
export function buildLogDraft(
  routine: Pick<Routine, 'exercises'>,
  trainingMaxFor: (exerciseTemplateId: string) => number | null,
  estimated1RMFor: (exerciseTemplateId: string) => number | null,
  loadModifierPercent: number | null,
  locale = 'en',
): LogExerciseDraft[] {
  return routine.exercises.map((ex) => ({
    title: ex.title,
    notes: ex.notes || '',
    restSeconds: ex.rest_seconds ?? null,
    exerciseTemplateId: ex.exercise_template_id,
    sets: (ex.sets ?? []).map((set) => {
      const grams =
        plannedSetGrams(
          set,
          trainingMaxFor(ex.exercise_template_id),
          estimated1RMFor(ex.exercise_template_id),
          loadModifierPercent,
        ) ??
        set.load_in_grams ??
        null;
      const isTimed = set.duration_in_seconds != null && set.reps == null;
      const hasWeight =
        set.prescription_target_type != null || (grams != null && grams > 0 && !isTimed);
      return {
        type: set.type,
        reps: String(set.prescribed_min_reps ?? set.reps ?? ''),
        kg: hasWeight && grams != null ? kgString(grams, locale) : '',
        seconds: isTimed ? String(set.duration_in_seconds) : '',
        hasWeight,
        isTimed,
        rpe: set.rpe ?? null,
        distanceMm: set.distance_in_millimeters ?? null,
      };
    }),
  }));
}

const parseNumber = (v: string): number | null => {
  const t = v.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};

/** Keys ("ex.set.field") of inputs that aren't a valid non-negative number. */
export function invalidLogFields(draft: LogExerciseDraft[]): string[] {
  const bad: string[] = [];
  draft.forEach((ex, ei) =>
    ex.sets.forEach((s, si) => {
      for (const field of ['reps', 'kg', 'seconds'] as const) {
        const n = parseNumber(s[field]);
        if (n != null && (Number.isNaN(n) || n < 0)) bad.push(`${ei}.${si}.${field}`);
      }
      const reps = parseNumber(s.reps);
      if (reps != null && !Number.isInteger(reps)) bad.push(`${ei}.${si}.reps`);
    }),
  );
  return bad;
}

/** Workout duration input: empty → null (no duration); otherwise whole minutes, 1–600. */
export function parseDurationMinutes(value: string): number | null {
  const n = parseNumber(value);
  if (n == null) return null;
  if (Number.isNaN(n) || !Number.isInteger(n) || n < 1 || n > 600) return NaN;
  return n;
}

/** The logged sets in the shape POST /workouts/create expects. */
export function draftToWorkoutExercises(draft: LogExerciseDraft[]): CreateExercise[] {
  return draft.map((ex, idx) => ({
    index: idx,
    title: ex.title,
    notes: ex.notes,
    rest_seconds: ex.restSeconds,
    exercise_template_id: ex.exerciseTemplateId,
    sets: ex.sets.map((s, si) => {
      const kg = parseNumber(s.kg);
      const reps = parseNumber(s.reps);
      const seconds = parseNumber(s.seconds);
      return {
        index: si,
        type: s.type,
        load_in_grams: kg != null && !Number.isNaN(kg) ? Math.round(kg * 1000) : null,
        reps: reps != null && !Number.isNaN(reps) ? reps : null,
        distance_in_millimeters: s.distanceMm,
        duration_in_seconds: seconds != null && !Number.isNaN(seconds) ? seconds : null,
        rpe: s.rpe,
      };
    }),
  }));
}

/** Start and end of a workout logged now that took `minutes` (start = end when unknown). */
export function workoutTimes(now: Date, minutes: number | null): { start: string; end: string } {
  const end = now.toISOString();
  const start = minutes ? new Date(now.getTime() - minutes * 60_000).toISOString() : end;
  return { start, end };
}
