import type { Exercise, Routine, Set, Workout } from '@/models/routine';

/**
 * How a trainer sets the weight of one exercise in a client's program.
 *
 * - `per_set`: plain sets. Weight, reps and RPE live on each set of the client's
 *   routine copy.
 * - `working_weight`: `fixed_weight` sets. The client's weight is one training max for
 *   the exercise (it replaces the routine's prescribed weight on every set). Reps and RPE
 *   stay per set.
 * - `training_max`: `percent_1rm` sets. The training max is the base the percentages are
 *   taken from. Nothing per set is edited here.
 * - `none`: no load or reps to set (e.g. timed or distance work).
 */
export type TargetKind = 'per_set' | 'working_weight' | 'training_max' | 'none';

export interface SetDraft {
  id: string;
  /** Inputs are strings so a half-typed value ("12.") survives re-renders. */
  kg: string;
  reps: string;
  rpe: string;
}

export interface ExerciseDraft {
  exerciseId: string;
  exerciseTemplateId: string;
  kind: TargetKind;
  sets: SetDraft[];
  /** The training max (kg) for `working_weight` and `training_max`. */
  maxKg: string;
}

export type RoutineDraft = Record<string, ExerciseDraft>;

/** A previous performance of one set, for "last time". */
export interface LastSet {
  grams: number | null;
  reps: number | null;
}

export const KG_STEP = 2.5;
const MAX_GRAMS = 1_000_000;

export function targetKind(exercise: Exercise): TargetKind {
  const sets = exercise.sets ?? [];
  if (sets.some((s) => s.prescription_target_type === 'percent_1rm')) return 'training_max';
  if (sets.some((s) => s.prescription_target_type === 'fixed_weight')) return 'working_weight';
  if (sets.some((s) => s.load_in_grams != null || s.reps != null)) return 'per_set';
  return 'none';
}

export const tmKey = (routineId: string, exerciseTemplateId: string) =>
  `${routineId}:${exerciseTemplateId}`;

export function sortedSets(exercise: Exercise): Set[] {
  return [...(exercise.sets ?? [])].sort((a, b) => a.index - b.index);
}

export function sortedExercises(routine: Routine): Exercise[] {
  return [...(routine.exercises ?? [])].sort((a, b) => a.index - b.index);
}

export function gramsToKgString(grams: number | null | undefined): string {
  if (grams == null) return '';
  return String(Math.round(grams / 10) / 100);
}

/** Parses a kg input. Empty → null; anything not a weight in range → NaN. */
export function parseKg(value: string): number | null {
  const v = value.trim().replace(',', '.');
  if (v === '') return null;
  const kg = Number(v);
  if (!Number.isFinite(kg) || kg < 0) return NaN;
  const grams = Math.round(kg * 1000);
  return grams > MAX_GRAMS ? NaN : grams;
}

/** Parses a whole-number input within [min, max]. Empty → null; invalid → NaN. */
export function parseWhole(value: string, min: number, max: number): number | null {
  const v = value.trim();
  if (v === '') return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) return NaN;
  return n;
}

/** Steps a kg input by `delta`, snapping to the 2.5 kg grid and never below zero. */
export function bumpKg(value: string, delta: number): string {
  const grams = parseKg(value);
  const kg = grams == null || Number.isNaN(grams) ? 0 : grams / 1000;
  const next = Math.max(0, Math.round((kg + delta) / KG_STEP) * KG_STEP);
  return String(Math.round(next * 100) / 100);
}

/** The editable starting point for every exercise in `routine`. */
export function initialDraft(routine: Routine, trainingMaxes: Map<string, number>): RoutineDraft {
  const draft: RoutineDraft = {};
  for (const ex of sortedExercises(routine)) {
    const kind = targetKind(ex);
    const sets = sortedSets(ex);
    const tm = trainingMaxes.get(tmKey(routine.id, ex.exercise_template_id));
    const prescribed = sets.find(
      (s) => s.prescribed_weight_in_grams != null,
    )?.prescribed_weight_in_grams;
    draft[ex.id] = {
      exerciseId: ex.id,
      exerciseTemplateId: ex.exercise_template_id,
      kind,
      sets: sets.map((s) => ({
        id: s.id,
        kg: gramsToKgString(s.load_in_grams),
        reps: s.reps != null ? String(s.reps) : '',
        rpe: s.rpe != null ? String(s.rpe) : '',
      })),
      maxKg: gramsToKgString(tm ?? (kind === 'working_weight' ? prescribed : null)),
    };
  }
  return draft;
}

/** The sets the client did last time for this exercise, in set order. */
export function lastSetsFor(exercise: Exercise, last: Workout | null): LastSet[] {
  if (!last) return [];
  const match = (last.exercises ?? []).find(
    (e) => e.exercise_template_id === exercise.exercise_template_id,
  );
  if (!match) return [];
  return sortedSets(match).map((s) => ({ grams: s.load_in_grams ?? null, reps: s.reps ?? null }));
}

/** Fills targets from the client's last performance. Exercises they didn't do are left alone. */
export function copyLastSession(
  routine: Routine,
  draft: RoutineDraft,
  last: Workout | null,
): RoutineDraft {
  const next: RoutineDraft = { ...draft };
  for (const ex of sortedExercises(routine)) {
    const d = draft[ex.id];
    const done = lastSetsFor(ex, last);
    if (!d || done.length === 0) continue;
    if (d.kind === 'per_set') {
      next[ex.id] = {
        ...d,
        sets: d.sets.map((s, i) => {
          const prev = done[i];
          if (!prev) return s;
          return {
            ...s,
            kg: prev.grams != null && s.kg !== '' ? gramsToKgString(prev.grams) : s.kg,
            reps: prev.reps != null && s.reps !== '' ? String(prev.reps) : s.reps,
          };
        }),
      };
    } else if (d.kind === 'working_weight') {
      const top = Math.max(...done.map((s) => s.grams ?? 0));
      if (top > 0) next[ex.id] = { ...d, maxKg: gramsToKgString(top) };
    }
  }
  return next;
}

/** Field names in `draft` that can't be saved, keyed by exercise id. */
export function invalidFields(draft: RoutineDraft): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const d of Object.values(draft)) {
    const bad: string[] = [];
    if (d.kind === 'working_weight' || d.kind === 'training_max') {
      const g = parseKg(d.maxKg);
      if (Number.isNaN(g)) bad.push('max');
    }
    d.sets.forEach((s, i) => {
      if (d.kind === 'per_set' && Number.isNaN(parseKg(s.kg))) bad.push(`${i}.kg`);
      if (d.kind !== 'training_max') {
        if (Number.isNaN(parseWhole(s.reps, 0, 999))) bad.push(`${i}.reps`);
        if (Number.isNaN(parseWhole(s.rpe, 1, 10))) bad.push(`${i}.rpe`);
      }
    });
    if (bad.length) out[d.exerciseId] = bad;
  }
  return out;
}

interface SetChange {
  load_in_grams?: number;
  reps?: number;
  rpe?: number;
}

/**
 * What changed on one set. A field cleared to empty counts as "keep": the API can't
 * clear a load, rep or RPE target, only replace it.
 */
function setChange(original: Set, d: SetDraft, kind: TargetKind): SetChange {
  const change: SetChange = {};
  if (kind === 'per_set') {
    const g = parseKg(d.kg);
    if (g != null && !Number.isNaN(g) && g !== (original.load_in_grams ?? null)) {
      change.load_in_grams = g;
    }
  }
  if (kind === 'per_set' || kind === 'working_weight') {
    const reps = parseWhole(d.reps, 0, 999);
    if (reps != null && !Number.isNaN(reps) && reps !== (original.reps ?? null)) change.reps = reps;
    const rpe = parseWhole(d.rpe, 1, 10);
    if (rpe != null && !Number.isNaN(rpe) && rpe !== (original.rpe ?? null)) change.rpe = rpe;
  }
  return change;
}

/** One saved value per row the trainer touched, for the "N changes" footer. */
export function countChanges(
  routine: Routine,
  draft: RoutineDraft,
  trainingMaxes: Map<string, number>,
): number {
  return (
    buildTrainingMaxUpdates(routine, draft, trainingMaxes).length +
    sortedExercises(routine).reduce((n, ex) => {
      const d = draft[ex.id];
      if (!d) return n;
      return (
        n +
        sortedSets(ex).filter((s, i) => {
          const sd = d.sets[i];
          return sd && Object.keys(setChange(s, sd, d.kind)).length > 0;
        }).length
      );
    }, 0)
  );
}

/** Training maxes that differ from what's saved. */
export function buildTrainingMaxUpdates(
  routine: Routine,
  draft: RoutineDraft,
  trainingMaxes: Map<string, number>,
): { routine_id: string; exercise_template_id: string; load_in_grams: number }[] {
  const out: { routine_id: string; exercise_template_id: string; load_in_grams: number }[] = [];
  const seen = new globalThis.Set<string>();
  for (const ex of sortedExercises(routine)) {
    const d = draft[ex.id];
    if (!d || (d.kind !== 'working_weight' && d.kind !== 'training_max')) continue;
    const key = tmKey(routine.id, ex.exercise_template_id);
    if (seen.has(key)) continue;
    seen.add(key);
    const grams = parseKg(d.maxKg);
    if (grams == null || Number.isNaN(grams) || grams === 0) continue;
    const saved =
      trainingMaxes.get(key) ??
      (d.kind === 'working_weight'
        ? (sortedSets(ex).find((s) => s.prescribed_weight_in_grams != null)
            ?.prescribed_weight_in_grams ?? null)
        : null);
    if (grams !== saved) {
      out.push({
        routine_id: routine.id,
        exercise_template_id: ex.exercise_template_id,
        load_in_grams: grams,
      });
    }
  }
  return out;
}

/**
 * The PATCH body for the client's routine copy, or null when no set changed.
 *
 * The API matches exercises and sets by id and deletes any it isn't sent, so every
 * exercise and set goes in with its id and current values. Prescription fields are left
 * out, which the API reads as "unchanged".
 */
export function buildRoutineUpdate(routine: Routine, draft: RoutineDraft) {
  let changed = false;
  const exercises = sortedExercises(routine).map((ex) => {
    const d = draft[ex.id];
    return {
      id: ex.id,
      index: ex.index,
      title: ex.title,
      notes: ex.notes ?? '',
      rest_seconds: ex.rest_seconds ?? null,
      exercise_template_id: ex.exercise_template_id,
      sets: sortedSets(ex).map((s, i) => {
        const change = d && d.sets[i] ? setChange(s, d.sets[i], d.kind) : {};
        if (Object.keys(change).length > 0) changed = true;
        return {
          id: s.id,
          index: s.index,
          type: s.type,
          load_in_grams: change.load_in_grams ?? s.load_in_grams ?? null,
          reps: change.reps ?? s.reps ?? null,
          distance_in_millimeters: s.distance_in_millimeters ?? null,
          duration_in_seconds: s.duration_in_seconds ?? null,
          rpe: change.rpe ?? s.rpe ?? null,
        };
      }),
    };
  });
  return changed ? { title: routine.title, exercises } : null;
}
