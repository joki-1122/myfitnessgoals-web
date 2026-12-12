import { describe, it, expect } from 'vitest';
import {
  buildRoutineUpdate,
  buildTrainingMaxUpdates,
  bumpKg,
  copyLastSession,
  countChanges,
  initialDraft,
  invalidFields,
  lastSetsFor,
  parseKg,
  targetKind,
} from '../lib/targets';
import { SetType } from '../constants/enums';
import type { Exercise, Routine, Set, Workout } from '../models/routine';

const set = (id: string, index: number, fields: Partial<Set> = {}): Set => ({
  id,
  index,
  type: SetType.Normal,
  exercise_id: 'e',
  created_at: '',
  updated_at: '',
  ...fields,
});

const exercise = (id: string, templateId: string, index: number, sets: Set[]): Exercise => ({
  id,
  index,
  title: id,
  notes: '',
  rest_seconds: 90,
  sets,
  exercise_template_id: templateId,
  created_at: '',
  updated_at: '',
});

const deadlift = exercise('dl', 'tpl-dl', 0, [
  set('dl1', 0, { load_in_grams: 115000, reps: 5, rpe: 8 }),
  set('dl2', 1, { load_in_grams: 115000, reps: 5, rpe: 8 }),
]);
const row = exercise('row', 'tpl-row', 1, [
  set('row1', 0, {
    prescription_target_type: 'fixed_weight',
    prescribed_weight_in_grams: 60000,
    reps: 8,
  }),
]);
const pullup = exercise('pu', 'tpl-pu', 2, [
  set('pu1', 0, { prescription_target_type: 'percent_1rm', prescribed_percent_1rm: 80 }),
  set('pu2', 1, { prescription_target_type: 'percent_1rm', prescribed_percent_1rm: 80 }),
]);
const plank = exercise('pl', 'tpl-pl', 3, [set('pl1', 0, { duration_in_seconds: 60 })]);

const routine: Routine = {
  id: 'r1',
  title: 'Pull Day',
  user_id: 'client',
  exercises: [pullup, deadlift, row, plank],
  created_at: '',
  updated_at: '',
};

const noMaxes = new Map<string, number>();

describe('targetKind', () => {
  it('sorts exercises by how their weight is set', () => {
    expect(targetKind(deadlift)).toBe('per_set');
    expect(targetKind(row)).toBe('working_weight');
    expect(targetKind(pullup)).toBe('training_max');
    expect(targetKind(plank)).toBe('none');
  });
});

describe('parseKg / bumpKg', () => {
  it('parses kg with a comma or dot and rejects nonsense', () => {
    expect(parseKg('72,5')).toBe(72500);
    expect(parseKg('')).toBeNull();
    expect(parseKg('-1')).toBeNaN();
    expect(parseKg('abc')).toBeNaN();
    expect(parseKg('1001')).toBeNaN();
  });

  it('steps on the 2.5 kg grid and stops at zero', () => {
    expect(bumpKg('115', 2.5)).toBe('117.5');
    expect(bumpKg('116', 2.5)).toBe('117.5');
    expect(bumpKg('1', -2.5)).toBe('0');
    expect(bumpKg('', 2.5)).toBe('2.5');
  });
});

describe('initialDraft', () => {
  it('starts from saved values, the training max winning over the prescribed weight', () => {
    const d = initialDraft(routine, new Map([['r1:tpl-row', 65000]]));
    expect(d.dl.sets.map((s) => s.kg)).toEqual(['115', '115']);
    expect(d.row.maxKg).toBe('65');
    expect(d.pu.maxKg).toBe('');
  });

  it('falls back to the prescribed weight for a fixed-weight exercise', () => {
    expect(initialDraft(routine, noMaxes).row.maxKg).toBe('60');
  });
});

describe('buildRoutineUpdate', () => {
  it('returns null when nothing on a set changed', () => {
    expect(buildRoutineUpdate(routine, initialDraft(routine, noMaxes))).toBeNull();
  });

  it('sends every exercise and set with its id, changing only the edited fields', () => {
    const d = initialDraft(routine, noMaxes);
    d.dl.sets[0].kg = '120';
    d.row.sets[0].reps = '10';
    const body = buildRoutineUpdate(routine, d)!;
    expect(body.title).toBe('Pull Day');
    expect(body.exercises.map((e) => e.id)).toEqual(['dl', 'row', 'pu', 'pl']);
    const dl = body.exercises[0];
    expect(dl.rest_seconds).toBe(90);
    expect(dl.sets).toEqual([
      expect.objectContaining({ id: 'dl1', load_in_grams: 120000, reps: 5, rpe: 8 }),
      expect.objectContaining({ id: 'dl2', load_in_grams: 115000 }),
    ]);
    expect(body.exercises[1].sets[0]).toEqual(expect.objectContaining({ id: 'row1', reps: 10 }));
    // Prescriptions stay untouched: the API treats missing fields as unchanged.
    expect(body.exercises[1].sets[0]).not.toHaveProperty('prescription_target_type');
    expect(body.exercises[3].sets[0]).toEqual(
      expect.objectContaining({ id: 'pl1', duration_in_seconds: 60 }),
    );
  });

  it('treats a cleared field as keep', () => {
    const d = initialDraft(routine, noMaxes);
    d.dl.sets[0].rpe = '';
    expect(buildRoutineUpdate(routine, d)).toBeNull();
  });
});

describe('buildTrainingMaxUpdates', () => {
  it('sends only maxes that differ from what is saved', () => {
    const maxes = new Map([['r1:tpl-row', 65000]]);
    const d = initialDraft(routine, maxes);
    expect(buildTrainingMaxUpdates(routine, d, maxes)).toEqual([]);
    d.row.maxKg = '67.5';
    d.pu.maxKg = '40';
    expect(buildTrainingMaxUpdates(routine, d, maxes)).toEqual([
      { routine_id: 'r1', exercise_template_id: 'tpl-row', load_in_grams: 67500 },
      { routine_id: 'r1', exercise_template_id: 'tpl-pu', load_in_grams: 40000 },
    ]);
  });

  it('does not save the prescribed weight back as a max when untouched', () => {
    const d = initialDraft(routine, noMaxes);
    expect(buildTrainingMaxUpdates(routine, d, noMaxes)).toEqual([]);
  });
});

describe('countChanges / invalidFields', () => {
  it('counts each changed set and each changed max once', () => {
    const d = initialDraft(routine, noMaxes);
    d.dl.sets[0].kg = '120';
    d.dl.sets[1].reps = '4';
    d.pu.maxKg = '40';
    expect(countChanges(routine, d, noMaxes)).toBe(3);
  });

  it('flags values the API would reject', () => {
    const d = initialDraft(routine, noMaxes);
    d.dl.sets[1].rpe = '11';
    d.row.maxKg = 'x';
    expect(invalidFields(d)).toEqual({ dl: ['1.rpe'], row: ['max'] });
  });
});

describe('last session', () => {
  const last = {
    id: 'w',
    title: 'Pull Day',
    description: '',
    user_id: 'client',
    start_time: '2026-11-18T10:00:00Z',
    end_time: '2026-11-18T11:00:00Z',
    created_at: '',
    updated_at: '',
    exercises: [
      exercise('x1', 'tpl-dl', 0, [
        set('a', 0, { load_in_grams: 117500, reps: 5 }),
        set('b', 1, { load_in_grams: 117500, reps: 4 }),
      ]),
      exercise('x2', 'tpl-row', 1, [
        set('c', 0, { load_in_grams: 62500, reps: 8 }),
        set('d', 1, { load_in_grams: 65000, reps: 8 }),
      ]),
    ],
  } as Workout;

  it('matches the last workout by exercise template', () => {
    expect(lastSetsFor(deadlift, last)).toEqual([
      { grams: 117500, reps: 5 },
      { grams: 117500, reps: 4 },
    ]);
    expect(lastSetsFor(pullup, last)).toEqual([]);
    expect(lastSetsFor(deadlift, null)).toEqual([]);
  });

  it('copies per-set values and the top set for a working weight', () => {
    const d = copyLastSession(routine, initialDraft(routine, noMaxes), last);
    expect(d.dl.sets.map((s) => [s.kg, s.reps])).toEqual([
      ['117.5', '5'],
      ['117.5', '4'],
    ]);
    expect(d.row.maxKg).toBe('65');
    expect(d.pu.maxKg).toBe('');
  });
});
