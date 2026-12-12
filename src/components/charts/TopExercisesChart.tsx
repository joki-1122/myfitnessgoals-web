'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2, Dumbbell } from 'lucide-react';
import { Workout } from '@/models/routine';
import ChartRangeSelect from '@/components/charts/ChartRangeSelect';
import { ChartRangePreset, filterWorkoutsByRange } from '@/lib/chart-range';

const COLORS = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
  'var(--color-chart-5)',
];

interface TopExercisesChartProps {
  workouts: Workout[];
  isLoading: boolean;
}

export default function TopExercisesChart({ workouts, isLoading }: TopExercisesChartProps) {
  const t = useTranslations('ClientDashboard');
  const [rangePreset, setRangePreset] = useState<ChartRangePreset>('90d');

  const filteredWorkouts = useMemo(
    () => filterWorkoutsByRange(workouts, rangePreset),
    [workouts, rangePreset],
  );

  const data = useMemo(() => {
    const freqMap = new Map<string, number>();
    for (const workout of filteredWorkouts) {
      for (const exercise of workout.exercises || []) {
        const name =
          exercise.exerciseTemplate?.name ||
          exercise.exercise_template?.name ||
          exercise.title ||
          'Unknown';
        freqMap.set(name, (freqMap.get(name) || 0) + 1);
      }
    }
    return Array.from(freqMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count], i) => ({ name, count, color: COLORS[i % COLORS.length] }));
  }, [filteredWorkouts]);

  const maxCount = data[0]?.count ?? 1;

  return (
    <div className="rounded-lg bg-card border border-border/50 p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 h-6 w-1 shrink-0 rounded-full bg-gradient-to-b from-success to-teal-accent" />
          <div className="min-w-0">
            <h3 className="text-lg font-light text-foreground">{t('top_exercises')}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t('top_exercises_desc')}</p>
          </div>
        </div>
        <ChartRangeSelect
          value={rangePreset}
          onChange={setRangePreset}
          labels={{
            '30d': t('strength_range_30d'),
            '90d': t('strength_range_90d'),
            '180d': t('strength_range_180d'),
            '365d': t('strength_range_365d'),
          }}
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <Dumbbell className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-light text-foreground">{t('no_chart_data')}</p>
          <p className="text-xs text-muted-foreground">{t('no_chart_data_description')}</p>
        </div>
      ) : (
        <div className="space-y-2.5 pt-2">
          {data.map((item) => (
            <div key={item.name} className="flex items-center gap-2">
              <span className="text-[11px] text-foreground w-28 shrink-0 truncate">
                {item.name}
              </span>
              <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${(item.count / maxCount) * 100}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>
              <span className="text-[11px] tabular-nums text-muted-foreground w-4 text-right">
                {item.count}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
