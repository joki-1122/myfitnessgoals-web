'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Pie, PieChart, Cell } from 'recharts';
import { Loader2, Activity } from 'lucide-react';
import { Workout } from '@/models/routine';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import ChartRangeSelect from '@/components/charts/ChartRangeSelect';
import { ChartRangePreset, filterWorkoutsByRange } from '@/lib/chart-range';

const CARDIO_MODALITIES = new Set(['distance_and_duration', 'duration']);

const COLORS = ['var(--color-chart-1)', 'var(--color-chart-2)', 'var(--color-chart-3)'];

interface ModalitySplitChartProps {
  workouts: Workout[];
  isLoading: boolean;
}

export default function ModalitySplitChart({ workouts, isLoading }: ModalitySplitChartProps) {
  const t = useTranslations('ClientDashboard');
  const [rangePreset, setRangePreset] = useState<ChartRangePreset>('90d');

  const filteredWorkouts = useMemo(
    () => filterWorkoutsByRange(workouts, rangePreset),
    [workouts, rangePreset],
  );

  const data = useMemo(() => {
    let strength = 0;
    let cardio = 0;

    for (const workout of filteredWorkouts) {
      for (const exercise of workout.exercises || []) {
        const modality =
          exercise.exerciseTemplate?.modality || exercise.exercise_template?.modality;
        if (!modality) {
          strength++;
          continue;
        }
        if (CARDIO_MODALITIES.has(modality)) cardio++;
        else strength++;
      }
    }

    const total = strength + cardio;
    if (total === 0) return [];

    return [
      {
        name: t('modality_strength'),
        value: Math.round((strength / total) * 100),
        fill: COLORS[0],
      },
      { name: t('modality_cardio'), value: Math.round((cardio / total) * 100), fill: COLORS[1] },
    ].filter((d) => d.value > 0);
  }, [filteredWorkouts, t]);

  const chartConfig = useMemo(() => {
    const config: Record<string, { label: string; color: string }> = {};
    for (const d of data) config[d.name] = { label: d.name, color: d.fill };
    return config;
  }, [data]);

  const setStats = useMemo(() => {
    let totalSets = 0;
    let totalReps = 0;

    for (const workout of filteredWorkouts) {
      for (const exercise of workout.exercises || []) {
        for (const set of exercise.sets || []) {
          totalSets++;
          if (typeof set.reps === 'number' && set.reps > 0) totalReps += set.reps;
        }
      }
    }

    const avgSetsPerWorkout =
      filteredWorkouts.length > 0 ? Math.round(totalSets / filteredWorkouts.length) : 0;
    const avgRepsPerSet = totalSets > 0 ? Math.round(totalReps / totalSets) : 0;

    return { totalSets, avgSetsPerWorkout, avgRepsPerSet };
  }, [filteredWorkouts]);

  return (
    <div className="rounded-lg bg-card border border-border/50 p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 h-6 w-1 shrink-0 rounded-full bg-gradient-to-b from-error to-warning" />
          <div className="min-w-0">
            <h3 className="text-lg font-light text-foreground">{t('modality_split')}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t('modality_split_desc')}</p>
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
            <Activity className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-light text-foreground">{t('no_chart_data')}</p>
          <p className="text-xs text-muted-foreground">{t('no_chart_data_description')}</p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-center gap-6">
            <ChartContainer id="modality-split" config={chartConfig} className="h-48 w-44 shrink-0">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={74}
                  strokeWidth={2}
                  stroke="var(--background)"
                >
                  {data.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>

            <div className="space-y-3">
              {data.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.fill }}
                  />
                  <span className="text-sm text-foreground flex-1">{item.name}</span>
                  <span className="text-sm font-normal tabular-nums">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-border/40 mt-4 pt-4 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-lg font-normal text-foreground tabular-nums">
                {setStats.totalSets}
              </p>
              <p className="text-[11px] text-muted-foreground">{t('total_sets')}</p>
            </div>
            <div>
              <p className="text-lg font-normal text-foreground tabular-nums">
                {setStats.avgSetsPerWorkout}
              </p>
              <p className="text-[11px] text-muted-foreground">{t('avg_sets_per_workout')}</p>
            </div>
            <div>
              <p className="text-lg font-normal text-foreground tabular-nums">
                {setStats.avgRepsPerSet || '--'}
              </p>
              <p className="text-[11px] text-muted-foreground">{t('avg_reps_per_set')}</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
