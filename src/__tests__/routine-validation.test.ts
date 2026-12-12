import { describe, it, expect } from 'vitest';
import { validateRoutineSets } from '@/lib/routineValidation';

describe('validateRoutineSets rep range', () => {
  it('rejects min reps above max reps when the target type is not set', () => {
    // The builder marks a rep range only by setting min/max; the type stays null.
    const error = validateRoutineSets([
      {
        title: 'Squat',
        sets: [{ prescription_target_type: null, prescribed_min_reps: 12, prescribed_max_reps: 8 }],
      },
    ]);
    expect(error).toEqual({
      key: 'validation_set_rep_range_order',
      values: { exercise: 'Squat', set: 1 },
    });
  });

  it('accepts a valid rep range', () => {
    const error = validateRoutineSets([
      { title: 'Squat', sets: [{ prescribed_min_reps: 8, prescribed_max_reps: 12 }] },
    ]);
    expect(error).toBeNull();
  });

  it('accepts fixed reps without a range', () => {
    const error = validateRoutineSets([{ title: 'Squat', sets: [{ reps: 10 }] }]);
    expect(error).toBeNull();
  });
});
