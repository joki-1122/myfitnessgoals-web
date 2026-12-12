import { Workout } from '@/models/routine';

export interface WorkoutFrequencyData {
  month: string;
  count: number;
}

export interface VolumeProgressionData {
  date: string;
  volumeKg: number;
}

export interface ExerciseBreakdownData {
  name: string;
  count: number;
  fill: string;
}

export interface DurationTrendData {
  date: string;
  minutes: number;
}

const CHART_COLORS = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
  'var(--color-chart-5)',
];

export function aggregateWorkoutFrequency(
  workouts: Workout[],
  monthsBack: number = 6,
): WorkoutFrequencyData[] {
  const now = new Date();

  // Build month buckets
  const months: Map<string, { label: string; count: number }> = new Map();
  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('default', { month: 'long' });
    months.set(key, { label, count: 0 });
  }

  // Count workouts per month
  for (const workout of workouts) {
    const workoutDate = new Date(workout.start_time || workout.created_at);
    const key = `${workoutDate.getFullYear()}-${String(workoutDate.getMonth() + 1).padStart(2, '0')}`;
    const bucket = months.get(key);
    if (bucket) {
      bucket.count++;
    }
  }

  return Array.from(months.values()).map(({ label, count }) => ({
    month: label,
    count,
  }));
}

export function aggregateVolumeProgression(workouts: Workout[]): VolumeProgressionData[] {
  const data: VolumeProgressionData[] = [];

  // Sort by date ascending
  const sorted = [...workouts].sort(
    (a, b) =>
      new Date(a.start_time || a.created_at).getTime() -
      new Date(b.start_time || b.created_at).getTime(),
  );

  for (const workout of sorted) {
    let totalVolume = 0;
    for (const exercise of workout.exercises || []) {
      for (const set of exercise.sets || []) {
        const load = set.load_in_grams || 0;
        const reps = set.reps || 0;
        totalVolume += (load * reps) / 1000; // grams to kg
      }
    }

    if (totalVolume > 0) {
      const date = new Date(workout.start_time || workout.created_at);
      data.push({
        date: date.toLocaleDateString('default', { month: 'short', day: 'numeric' }),
        volumeKg: Math.round(totalVolume),
      });
    }
  }

  return data;
}

export function aggregateExerciseBreakdown(
  workouts: Workout[],
  otherLabel: string = 'Other',
  maxSlices: number = 6,
): ExerciseBreakdownData[] {
  const freqMap: Map<string, number> = new Map();

  for (const workout of workouts) {
    for (const exercise of workout.exercises || []) {
      const title = exercise.title || 'Unknown';
      freqMap.set(title, (freqMap.get(title) || 0) + 1);
    }
  }

  // Sort by frequency descending
  const sorted = Array.from(freqMap.entries()).sort((a, b) => b[1] - a[1]);

  const topN = maxSlices - 1; // Reserve one slot for "Other"
  const top = sorted.slice(0, topN);
  const rest = sorted.slice(topN);

  const result: ExerciseBreakdownData[] = top.map(([name, count], i) => ({
    name,
    count,
    fill: CHART_COLORS[i % CHART_COLORS.length],
  }));

  if (rest.length > 0) {
    const otherCount = rest.reduce((sum, [, count]) => sum + count, 0);
    result.push({
      name: otherLabel,
      count: otherCount,
      fill: CHART_COLORS[topN % CHART_COLORS.length],
    });
  }

  return result;
}

export function aggregateDurationTrends(workouts: Workout[]): DurationTrendData[] {
  const data: DurationTrendData[] = [];

  const sorted = [...workouts].sort(
    (a, b) =>
      new Date(a.start_time || a.created_at).getTime() -
      new Date(b.start_time || b.created_at).getTime(),
  );

  for (const workout of sorted) {
    if (!workout.start_time || !workout.end_time) continue;

    const start = new Date(workout.start_time).getTime();
    const end = new Date(workout.end_time).getTime();
    const minutes = Math.round((end - start) / 60000);

    if (minutes > 0 && minutes < 300) {
      const date = new Date(workout.start_time);
      data.push({
        date: date.toLocaleDateString('default', { month: 'short', day: 'numeric' }),
        minutes,
      });
    }
  }

  return data;
}
