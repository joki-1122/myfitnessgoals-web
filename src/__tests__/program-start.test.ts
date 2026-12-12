import { describe, it, expect } from 'vitest';
import {
  suggestStartDate,
  planSessionDates,
  firstWeek,
  mapCopiedRoutineIds,
  weekPattern,
  workoutsPerWeek,
} from '../lib/program-start';
import type { Program, ProgramDay, WeekTemplate } from '../models/program';

const day = (weekday: number, routineId: string | null): ProgramDay => ({
  id: `${weekday}-${routineId}`,
  weekday,
  slot_type: routineId ? 'routine' : 'rest',
  routine_id: routineId,
});

const week = (index: number, days: ProgramDay[]): WeekTemplate => ({
  id: `w${index}`,
  week_index: index,
  days,
});

const program = (durationWeeks: number, weeks: WeekTemplate[]): Program => ({
  id: 'p',
  title: 'PPL',
  duration_weeks: durationWeeks,
  week_templates: weeks,
});

describe('suggestStartDate', () => {
  it('keeps a Monday', () => {
    expect(suggestStartDate('2026-11-23')).toBe('2026-11-23');
  });

  it('moves any other day to the next Monday', () => {
    expect(suggestStartDate('2026-11-20')).toBe('2026-11-23'); // Friday
    expect(suggestStartDate('2026-11-22')).toBe('2026-11-23'); // Sunday
    expect(suggestStartDate('2026-11-24')).toBe('2026-11-30'); // Tuesday
  });

  it('crosses month and year ends', () => {
    expect(suggestStartDate('2026-12-30')).toBe('2027-01-04');
  });
});

describe('planSessionDates', () => {
  const ppl = program(2, [week(0, [day(1, 'push'), day(3, 'pull'), day(5, 'legs'), day(2, null)])]);

  it('places each training weekday across the whole block', () => {
    const planned = planSessionDates(ppl, '2026-11-23');
    expect(planned).toHaveLength(6);
    expect(planned.map((p) => p.date)).toEqual([
      '2026-11-23',
      '2026-11-25',
      '2026-11-27',
      '2026-11-30',
      '2026-12-02',
      '2026-12-04',
    ]);
    expect(planned[1].routineId).toBe('pull');
  });

  it('starting mid-week keeps a seven-day first week', () => {
    const planned = planSessionDates(ppl, '2026-11-25'); // Wednesday
    expect(firstWeek(planned, '2026-11-25').map((p) => [p.date, p.routineId])).toEqual([
      ['2026-11-25', 'pull'],
      ['2026-11-27', 'legs'],
      ['2026-11-30', 'push'],
    ]);
  });

  it('cycles week templates in week_index order', () => {
    const ab = program(3, [week(1, [day(2, 'b')]), week(0, [day(1, 'a')])]);
    expect(planSessionDates(ab, '2026-11-23').map((p) => p.routineId)).toEqual(['a', 'b', 'a']);
  });

  it('is empty without weeks or duration', () => {
    expect(planSessionDates(program(4, []), '2026-11-23')).toEqual([]);
    expect(planSessionDates(program(0, ppl.week_templates), '2026-11-23')).toEqual([]);
  });
});

describe('mapCopiedRoutineIds', () => {
  it('maps each template routine to the copy on the same week and weekday', () => {
    const source = program(4, [
      week(0, [day(1, 'push'), day(3, 'pull'), day(5, 'push')]),
      week(1, [day(1, 'legs'), day(3, null)]),
    ]);
    const copy = program(4, [
      week(0, [day(1, 'push-c'), day(3, 'pull-c'), day(5, 'push-c')]),
      week(1, [day(1, 'legs-c'), day(3, null)]),
    ]);
    const map = mapCopiedRoutineIds(source, copy);
    expect(Object.fromEntries(map)).toEqual({ push: 'push-c', pull: 'pull-c', legs: 'legs-c' });
  });

  it('leaves out routines the copy has no matching day for', () => {
    const source = program(1, [week(0, [day(1, 'push'), day(2, 'pull')])]);
    const copy = program(1, [week(0, [day(1, 'push-c')])]);
    expect(mapCopiedRoutineIds(source, copy).has('pull')).toBe(false);
  });
});

describe('firstWeek without a start date', () => {
  it('is empty instead of throwing', () => {
    expect(firstWeek([], '')).toEqual([]);
  });
});

describe('weekPattern', () => {
  it('lists the first week Monday to Sunday with rest days as null', () => {
    const p = program(4, [
      week(1, [day(5, 'legs'), day(0, null)]),
      week(0, [day(1, 'push'), day(3, 'pull'), day(2, null)]),
    ]);
    expect(weekPattern(p).map((d) => [d.weekday, d.routineId])).toEqual([
      [1, 'push'],
      [2, null],
      [3, 'pull'],
      [4, null],
      [5, null],
      [6, null],
      [0, null],
    ]);
    expect(workoutsPerWeek(p)).toBe(2);
  });

  it('is seven rest days for a program with no weeks', () => {
    const p = program(4, []);
    expect(weekPattern(p).every((d) => d.routineId === null)).toBe(true);
    expect(workoutsPerWeek(p)).toBe(0);
  });
});
