import { Workout } from '@/models/routine';
import { StrengthProgressPoint, StrengthProgressSeries } from '@/models/analytics';

export interface WorkoutFrequencyData {
  month: string;
  count: number;
}

export interface VolumeProgressionData {
  date: string;
  dateLabel?: string;
  isoDate: string;
  volumeKg: number;
}

export interface ExerciseBreakdownData {
  name: string;
  count: number;
  fill: string;
}

export interface MuscleBreakdownItem {
  muscle: string;
  primaryHits: number;
  secondaryHits: number;
  totalScore: number;
  level: number; // 1–5 normalized intensity for the body-highlighter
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
  locale: string = 'default',
): WorkoutFrequencyData[] {
  const now = new Date();

  // Build month buckets
  const months: Map<string, { label: string; count: number }> = new Map();
  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString(locale, { month: 'short', year: 'numeric' });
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

export function aggregateVolumeProgression(
  workouts: Workout[],
  locale: string = 'default',
): VolumeProgressionData[] {
  const data: VolumeProgressionData[] = [];

  // Sort by date ascending
  const sorted = [...workouts].sort(
    (a, b) =>
      new Date(a.end_time || a.start_time || a.created_at).getTime() -
      new Date(b.end_time || b.start_time || b.created_at).getTime(),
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
        date: date.toLocaleDateString(locale, { month: 'short', day: 'numeric' }),
        dateLabel: date.toLocaleDateString(locale, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        isoDate: date.toISOString().split('T')[0],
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

export function aggregateMuscleBreakdown(workouts: Workout[]): MuscleBreakdownItem[] {
  const scoreMap = new Map<string, { primary: number; secondary: number }>();

  for (const workout of workouts) {
    for (const exercise of workout.exercises || []) {
      const template = exercise.exerciseTemplate ?? exercise.exercise_template;
      const primary = template?.primary_muscle_groups ?? [];
      const secondary = template?.secondary_muscle_groups ?? [];

      for (const m of primary) {
        const cur = scoreMap.get(m) ?? { primary: 0, secondary: 0 };
        cur.primary++;
        scoreMap.set(m, cur);
      }
      for (const m of secondary) {
        const cur = scoreMap.get(m) ?? { primary: 0, secondary: 0 };
        cur.secondary++;
        scoreMap.set(m, cur);
      }
    }
  }

  if (scoreMap.size === 0) return [];

  const raw = Array.from(scoreMap.entries()).map(([muscle, { primary, secondary }]) => ({
    muscle,
    primaryHits: primary,
    secondaryHits: secondary,
    totalScore: primary + secondary * 0.5,
  }));

  const maxScore = Math.max(...raw.map((i) => i.totalScore));

  return raw
    .map((item) => ({
      ...item,
      level: Math.max(1, Math.round((item.totalScore / maxScore) * 5)),
    }))
    .sort((a, b) => b.totalScore - a.totalScore);
}

export function aggregateDurationTrends(
  workouts: Workout[],
  locale: string = 'default',
): DurationTrendData[] {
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
        date: date.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' }),
        minutes,
      });
    }
  }

  return data;
}

export function aggregateStrengthProgressSeries(workouts: Workout[]): StrengthProgressSeries[] {
  const seriesMap = new Map<
    string,
    {
      exercise_template_id: string;
      exercise_name: string;
      points: StrengthProgressPoint[];
    }
  >();

  const sorted = [...workouts].sort(
    (a, b) =>
      new Date(a.end_time || a.start_time || a.created_at).getTime() -
      new Date(b.end_time || b.start_time || b.created_at).getTime(),
  );

  for (const workout of sorted) {
    const periodStart = workout.end_time || workout.start_time || workout.created_at;
    if (!periodStart) continue;

    for (const exercise of workout.exercises || []) {
      const exerciseId = exercise.exercise_template_id || exercise.id || exercise.title;
      if (!exerciseId) continue;

      let topLoadKg: number | null = null;
      let topReps: number | null = null;

      for (const set of exercise.sets || []) {
        const loadKg =
          typeof set.load_in_grams === 'number' && set.load_in_grams > 0
            ? Number((set.load_in_grams / 1000).toFixed(2))
            : null;

        if (loadKg == null) continue;

        if (topLoadKg == null || loadKg > topLoadKg) {
          topLoadKg = loadKg;
          topReps = typeof set.reps === 'number' ? set.reps : null;
          continue;
        }

        if (
          loadKg === topLoadKg &&
          typeof set.reps === 'number' &&
          (topReps == null || set.reps > topReps)
        ) {
          topReps = set.reps;
        }
      }

      if (topLoadKg == null) continue;

      const existing = seriesMap.get(exerciseId) ?? {
        exercise_template_id: exerciseId,
        exercise_name:
          exercise.exercise_template?.name ||
          exercise.exerciseTemplate?.name ||
          exercise.title ||
          'Unknown exercise',
        points: [],
      };

      existing.points.push({
        period_start: periodStart,
        top_load_kg: topLoadKg,
        top_reps: topReps,
      });

      seriesMap.set(exerciseId, existing);
    }
  }

  return Array.from(seriesMap.values())
    .map((series) => ({
      ...series,
      points: series.points.sort(
        (a, b) => new Date(a.period_start).getTime() - new Date(b.period_start).getTime(),
      ),
    }))
    .filter((series) => series.points.length > 0);
}
