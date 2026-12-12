import { formatDistanceToNow } from 'date-fns';
import { hr } from 'date-fns/locale';

const API_DATE_PATTERN = /^(\d{2})-(\d{2})-(\d{4})$/;
const INPUT_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Whole calendar days from today (local) until a DD-MM-YYYY or YYYY-MM-DD
 * date: 0 = today, negative = past. Null when the date can't be read.
 * `new Date('24-11-2026')` is Invalid Date and `new Date('12-01-2027')` reads
 * as 1 December, so API dates must not go through the Date constructor.
 */
export function daysUntilDate(dateString: string, now: Date = new Date()): number | null {
  const iso = apiDateToInputDate(dateString);
  const match = iso.match(INPUT_DATE_PATTERN);
  if (!match) return null;
  const [, year, month, day] = match;
  const target = Date.UTC(Number(year), Number(month) - 1, Number(day));
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86_400_000);
}

export function apiDateToInputDate(dateString: string): string {
  if (!dateString) return '';

  const apiDate = dateString.match(API_DATE_PATTERN);
  if (apiDate) {
    const [, day, month, year] = apiDate;
    return `${year}-${month}-${day}`;
  }

  const inputDate = dateString.match(INPUT_DATE_PATTERN);
  if (inputDate) {
    return dateString;
  }

  // A timestamp ("2026-11-24T00:00:00+01:00"): keep the calendar date as written.
  // Converting to UTC first would turn midnight in the client's timezone into the
  // previous day.
  const timestamp = dateString.match(/^(\d{4}-\d{2}-\d{2})T/);
  if (timestamp) {
    return timestamp[1];
  }

  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return dateString;
  }

  return date.toISOString().split('T')[0];
}

export function inputDateToApiDate(dateString: string): string {
  const inputDate = dateString.match(INPUT_DATE_PATTERN);
  if (!inputDate) {
    return dateString;
  }

  const [, year, month, day] = inputDate;
  return `${day}-${month}-${year}`;
}

/**
 * Format a date string for display.
 * Handles DD-MM-YYYY, ISO 8601, and other common formats.
 */
export function formatDate(
  dateString: string,
  locale: string = 'en',
  options?: Intl.DateTimeFormatOptions,
): string {
  if (!dateString) return '-';
  try {
    let date: Date;
    const ddmmyyyy = dateString.match(API_DATE_PATTERN);
    if (ddmmyyyy) {
      const [, day, month, year] = ddmmyyyy;
      date = new Date(Number(year), Number(month) - 1, Number(day));
    } else {
      date = new Date(dateString);
    }
    if (isNaN(date.getTime())) {
      return dateString;
    }
    return date.toLocaleDateString(
      locale === 'hr' ? 'hr-HR' : 'en-US',
      options ?? {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      },
    );
  } catch {
    return dateString;
  }
}

/**
 * Format a timestamp as a relative time, e.g. "2 hours ago" / "prije 2 sata".
 * Returns null for missing or unparseable values so callers can render their
 * own "Never" indicator.
 */
export function formatRelativeTime(
  dateString: string | null | undefined,
  locale: string = 'en',
): string | null {
  if (!dateString) return null;
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return null;
    return formatDistanceToNow(date, {
      addSuffix: true,
      locale: locale === 'hr' ? hr : undefined,
    });
  } catch {
    return null;
  }
}

/**
 * Calculate age from a date of birth string.
 */
export function calculateAge(dateOfBirth: string): number | '-' {
  if (!dateOfBirth) return '-';
  try {
    const inputDate = apiDateToInputDate(dateOfBirth);
    const dob = new Date(inputDate);
    if (isNaN(dob.getTime())) return '-';
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  } catch {
    return '-';
  }
}

/** Date shapes used in the UI, written per locale (Croatian puts the day first: "pon, 23. stu"). */
export type DateShape =
  | 'weekdayDayMonth' // pon, 23. stu · Mon, Nov 23
  | 'longWeekdayDayMonth' // ponedjeljak, 23. stu · Monday, Nov 23
  | 'dayMonth' // 23. stu · Nov 23
  | 'dayMonthYear' // 23. stu 2026. · Nov 23, 2026
  | 'longDayMonthYear' // 23. studenoga 2026. · November 23, 2026
  | 'weekdayDay'; // pon 23. · Mon 23

const DATE_SHAPES: Record<DateShape, { en: string; hr: string }> = {
  weekdayDayMonth: { en: 'EEE, MMM d', hr: 'EEE, d. MMM' },
  longWeekdayDayMonth: { en: 'EEEE, MMM d', hr: 'EEEE, d. MMM' },
  dayMonth: { en: 'MMM d', hr: 'd. MMM' },
  dayMonthYear: { en: 'MMM d, yyyy', hr: 'd. MMM yyyy.' },
  longDayMonthYear: { en: 'MMMM d, yyyy', hr: 'd. MMMM yyyy.' },
  weekdayDay: { en: 'EEE d', hr: 'EEE d.' },
};

/** The date-fns pattern for a date shape in the given app locale. */
export function datePattern(shape: DateShape, locale: string): string {
  return locale === 'hr' ? DATE_SHAPES[shape].hr : DATE_SHAPES[shape].en;
}
