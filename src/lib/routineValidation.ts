// Client-side validation of routine/workout save payloads.
//
// Mirrors the backend set/exercise rules so invalid values are caught before
// the request, with contextual feedback. The backend remains the source of
// truth (its 400 is the safety net) — this only improves UX and avoids a
// round-trip for violations the UI can produce.

const LOAD_MAX_GRAMS = 1_000_000; // 1000 kg
const DISTANCE_MAX_MM = 1_000_000_000; // 1000 km
const RPE_MIN = 1;
const RPE_MAX = 10;
const PERCENT_1RM_MIN = 1;
const PERCENT_1RM_MAX = 200;

export interface ValidatableSet {
  reps?: number | null;
  load_in_grams?: number | null;
  distance_in_millimeters?: number | null;
  duration_in_seconds?: number | null;
  rpe?: number | null;
  prescription_target_type?: string | null;
  prescribed_min_reps?: number | null;
  prescribed_max_reps?: number | null;
  prescribed_percent_1rm?: number | null;
}

export interface ValidatableExercise {
  title?: string;
  rest_seconds?: number | null;
  sets: ValidatableSet[];
}

/** A failed rule: `key` is a `routines` translation key taking {exercise, set}. */
export interface RoutineValidationError {
  key: string;
  values: { exercise: string; set?: number };
}

const isNum = (v: number | null | undefined): v is number => typeof v === 'number';

/**
 * Returns the first rule violation found, or null if the payload is valid.
 * `set` in the returned values is 1-based for display.
 */
export function validateRoutineSets(
  exercises: ValidatableExercise[],
): RoutineValidationError | null {
  for (const exercise of exercises) {
    const name = exercise.title?.trim() || '';

    if (isNum(exercise.rest_seconds) && exercise.rest_seconds < 0) {
      return { key: 'validation_exercise_rest_negative', values: { exercise: name } };
    }

    for (let i = 0; i < exercise.sets.length; i++) {
      const set = exercise.sets[i];
      const ctx = { exercise: name, set: i + 1 };

      if (isNum(set.reps) && set.reps < 0) {
        return { key: 'validation_set_reps_negative', values: ctx };
      }
      if (isNum(set.duration_in_seconds) && set.duration_in_seconds < 0) {
        return { key: 'validation_set_duration_negative', values: ctx };
      }
      if (
        isNum(set.load_in_grams) &&
        (set.load_in_grams < 0 || set.load_in_grams > LOAD_MAX_GRAMS)
      ) {
        return { key: 'validation_set_load_range', values: ctx };
      }
      if (
        isNum(set.distance_in_millimeters) &&
        (set.distance_in_millimeters < 0 || set.distance_in_millimeters > DISTANCE_MAX_MM)
      ) {
        return { key: 'validation_set_distance_range', values: ctx };
      }
      if (isNum(set.rpe) && (set.rpe < RPE_MIN || set.rpe > RPE_MAX)) {
        return { key: 'validation_set_rpe_range', values: ctx };
      }
      // The builder marks a rep range only by setting min/max reps (the target
      // type stays null), so check the order whenever both are set.
      if (
        isNum(set.prescribed_min_reps) &&
        isNum(set.prescribed_max_reps) &&
        set.prescribed_min_reps > set.prescribed_max_reps
      ) {
        return { key: 'validation_set_rep_range_order', values: ctx };
      }
      if (set.prescription_target_type === 'percent_1rm') {
        if (
          isNum(set.prescribed_percent_1rm) &&
          (set.prescribed_percent_1rm < PERCENT_1RM_MIN ||
            set.prescribed_percent_1rm > PERCENT_1RM_MAX)
        ) {
          return { key: 'validation_set_percent_1rm_range', values: ctx };
        }
      }
    }
  }

  return null;
}
