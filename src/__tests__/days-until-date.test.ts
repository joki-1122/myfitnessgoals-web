import { describe, it, expect } from 'vitest';
import { daysUntilDate } from '@/lib/date-utils';

describe('daysUntilDate', () => {
  const now = new Date(2026, 11, 11, 15, 30); // 11 Dec 2026, afternoon

  it('reads API dates as DD-MM-YYYY, including days above 12', () => {
    expect(daysUntilDate('24-12-2026', now)).toBe(13);
  });

  it('does not swap day and month', () => {
    expect(daysUntilDate('12-01-2027', now)).toBe(32);
  });

  it('is 0 for today and negative for past dates', () => {
    expect(daysUntilDate('11-12-2026', now)).toBe(0);
    expect(daysUntilDate('10-12-2026', now)).toBe(-1);
  });

  it('accepts YYYY-MM-DD and returns null for unreadable input', () => {
    expect(daysUntilDate('2026-12-18', now)).toBe(7);
    expect(daysUntilDate('', now)).toBeNull();
    expect(daysUntilDate('not a date', now)).toBeNull();
  });
});
