import { format } from 'date-fns';
import { hr } from 'date-fns/locale';
import { describe, it, expect } from 'vitest';
import { apiDateToInputDate, datePattern } from '../lib/date-utils';

describe('apiDateToInputDate', () => {
  it('converts DD-MM-YYYY and keeps YYYY-MM-DD', () => {
    expect(apiDateToInputDate('24-11-2026')).toBe('2026-11-24');
    expect(apiDateToInputDate('2026-11-24')).toBe('2026-11-24');
  });

  it('keeps the calendar date of a timestamp in the client timezone', () => {
    // Midnight in Zagreb is 23:00 the day before in UTC; the date must not slip back.
    expect(apiDateToInputDate('2026-11-24T00:00:00+01:00')).toBe('2026-11-24');
    expect(apiDateToInputDate('2026-11-24T00:00:00Z')).toBe('2026-11-24');
  });

  it('returns empty input unchanged', () => {
    expect(apiDateToInputDate('')).toBe('');
  });
});

describe('datePattern', () => {
  const d = new Date(2026, 10, 23); // Monday 23 November 2026
  it('puts the day first in Croatian', () => {
    expect(format(d, datePattern('weekdayDayMonth', 'hr'), { locale: hr })).toBe('pon, 23. stu');
    expect(format(d, datePattern('dayMonthYear', 'hr'), { locale: hr })).toBe('23. stu 2026.');
  });
  it('keeps the month first in English', () => {
    expect(format(d, datePattern('weekdayDayMonth', 'en'))).toBe('Mon, Nov 23');
    expect(format(d, datePattern('dayMonth', 'en'))).toBe('Nov 23');
  });
});
