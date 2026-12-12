import { BodyMetricEntry } from '@/models/analytics';
import { Workout } from '@/models/routine';

export type ChartRangePreset = '7d' | '14d' | '30d' | '90d' | '180d' | '365d';

export const PRESET_WEEKS: Record<ChartRangePreset, number> = {
  '7d': 1,
  '14d': 2,
  '30d': 4,
  '90d': 13,
  '180d': 26,
  '365d': 52,
};

export function getISOWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

const RANGE_DAYS: Record<ChartRangePreset, number> = {
  '7d': 7,
  '14d': 14,
  '30d': 30,
  '90d': 90,
  '180d': 180,
  '365d': 365,
};

function formatDateParam(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function getRangeStartMs(preset: ChartRangePreset) {
  return Date.now() - RANGE_DAYS[preset] * 24 * 60 * 60 * 1000;
}

export function getRangeDateParams(preset: ChartRangePreset) {
  const from = new Date(getRangeStartMs(preset));
  const to = new Date();

  return {
    from: formatDateParam(from),
    to: formatDateParam(to),
  };
}

export function monthsBackForRange(preset: ChartRangePreset) {
  switch (preset) {
    case '7d':
    case '14d':
    case '30d':
      return 1;
    case '90d':
      return 3;
    case '180d':
      return 6;
    case '365d':
      return 12;
    default:
      return 6;
  }
}

export function filterWorkoutsByRange(workouts: Workout[], preset: ChartRangePreset) {
  const since = getRangeStartMs(preset);

  return workouts.filter((workout) => {
    const raw = workout.end_time || workout.start_time || workout.created_at;
    const ts = raw ? new Date(raw).getTime() : Number.NaN;
    return !Number.isNaN(ts) && ts >= since;
  });
}

export function filterBodyMetricsByRange(metrics: BodyMetricEntry[], preset: ChartRangePreset) {
  const since = getRangeStartMs(preset);

  return metrics.filter((metric) => {
    const ts = new Date(metric.recorded_at).getTime();
    return !Number.isNaN(ts) && ts >= since;
  });
}
