import { describe, it, expect } from 'vitest';
import {
  buildLogDraft,
  draftToWorkoutExercises,
  invalidLogFields,
  parseDurationMinutes,
  workoutTimes,
} from '../lib/session-log';
import type { Routine } from '../models/routine';

const routine = {
  exercises: [
    {
      title: 'Bench',
      notes: '',
      rest_seconds: 120,
      exercise_template_id: 'bench',
      sets: [
        { type: 'Normal', reps: 5, load_in_grams: 60000 },
        {
          type: 'Normal',
          reps: 8,
          load_in_grams: 0,
          prescription_target_type: 'percent_1rm',
          prescribed_percent_1rm: 75,
        },
      ],
    },
    {
      title: 'Plank',
      notes: '',
      rest_seconds: null,
      exercise_template_id: 'plank',
      sets: [{ type: 'Normal', duration_in_seconds: 45 }],
    },
  ],
} as unknown as Pick<Routine, 'exercises'>;

const draft = () =>
  buildLogDraft(
    routine,
    (tpl) => (tpl === 'bench' ? 52500 : null),
    () => null,
    null,
  );

describe('buildLogDraft', () => {
  it('pre-fills reps and the planned weight, rounded for %1RM', () => {
    const [bench, plank] = draft();
    expect(bench.sets[0]).toMatchObject({ reps: '5', kg: '60', hasWeight: true, isTimed: false });
    expect(bench.sets[1]).toMatchObject({ reps: '8', kg: '39.5', hasWeight: true });
    expect(plank.sets[0]).toMatchObject({ seconds: '45', isTimed: true, hasWeight: false });
  });
});

describe('buildLogDraft in Croatian', () => {
  it('pre-fills kg with a decimal comma', () => {
    const [bench] = buildLogDraft(
      routine,
      (tpl) => (tpl === 'bench' ? 52500 : null),
      () => null,
      null,
      'hr',
    );
    expect(bench.sets[1].kg).toBe('39,5');
  });
});

describe('draftToWorkoutExercises', () => {
  it('keeps edits and reads a decimal comma', () => {
    const d = draft();
    d[0].sets[0].reps = '4';
    d[0].sets[0].kg = '62,5';
    const [bench, plank] = draftToWorkoutExercises(d);
    expect(bench.sets[0]).toMatchObject({ reps: 4, load_in_grams: 62500 });
    expect(bench.sets[1]).toMatchObject({ reps: 8, load_in_grams: 39500 });
    expect(plank.sets[0]).toMatchObject({ duration_in_seconds: 45, reps: null });
  });
});

describe('invalidLogFields', () => {
  it('flags letters, negatives and fractional reps', () => {
    const d = draft();
    d[0].sets[0].reps = '4.5';
    d[0].sets[1].kg = 'abc';
    d[1].sets[0].seconds = '-3';
    expect(invalidLogFields(d)).toEqual(['0.0.reps', '0.1.kg', '1.0.seconds']);
  });
});

describe('workout duration', () => {
  it('is optional, whole minutes from 1 to 600', () => {
    expect(parseDurationMinutes('')).toBeNull();
    expect(parseDurationMinutes('45')).toBe(45);
    expect(parseDurationMinutes('0')).toBeNaN();
    expect(parseDurationMinutes('12.5')).toBeNaN();
    expect(parseDurationMinutes('601')).toBeNaN();
  });

  it('sets the start that many minutes before now, or equal to it when unknown', () => {
    const now = new Date('2026-11-21T18:00:00Z');
    expect(workoutTimes(now, 45)).toEqual({
      start: '2026-11-21T17:15:00.000Z',
      end: '2026-11-21T18:00:00.000Z',
    });
    expect(workoutTimes(now, null)).toEqual({
      start: '2026-11-21T18:00:00.000Z',
      end: '2026-11-21T18:00:00.000Z',
    });
  });
});
