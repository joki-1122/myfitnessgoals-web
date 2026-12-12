import { apiDateToInputDate } from '@/lib/date-utils';

/**
 * How long a trainer–client contract runs. "ongoing" has no end date: the
 * collaboration lasts until the trainer (or client) ends it (#242).
 */
export type ContractDuration = 'ongoing' | '1' | '3' | '6' | '12' | 'custom';

export const CONTRACT_DURATIONS: readonly ContractDuration[] = [
  'ongoing',
  '1',
  '3',
  '6',
  '12',
  'custom',
];

/** Today's local date as YYYY-MM-DD (the format of <input type="date">). */
export function todayIso(): string {
  const now = new Date();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}

/**
 * Adds months and keeps the day inside the target month (31 Jan + 1 month =
 * 28/29 Feb), matching how the backend computes invite contract ends.
 */
export function addMonthsIso(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const lastDayOfTarget = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  const target = new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDayOfTarget)));
  return target.toISOString().split('T')[0];
}

/** End date (YYYY-MM-DD) for a duration, or '' when the contract is ongoing. */
export function durationEndIso(
  duration: ContractDuration,
  startIso: string,
  customEndIso: string,
): string {
  if (duration === 'ongoing') return '';
  if (duration === 'custom') return customEndIso;
  return addMonthsIso(startIso, Number(duration));
}

/** A contract without an end date runs until one side ends it. */
export function isOngoingContract(contract: { end_date?: string | null; is_ongoing?: boolean }) {
  return contract.is_ongoing ?? !contract.end_date;
}

/**
 * Sort key for a contract end date in DD-MM-YYYY. Ongoing contracts sort last
 * (they never end); unparseable dates sort first.
 */
export function contractEndSortValue(endDate: string | null | undefined): number {
  if (!endDate) return Number.POSITIVE_INFINITY;
  return contractDateSortValue(endDate);
}

/** Sort key for a DD-MM-YYYY contract date. */
export function contractDateSortValue(date: string | null | undefined): number {
  const iso = apiDateToInputDate(date ?? '');
  const time = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(time) ? 0 : time;
}
