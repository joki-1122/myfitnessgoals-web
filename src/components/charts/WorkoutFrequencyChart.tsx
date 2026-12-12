'use client';

import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Loader2, BarChart3 } from 'lucide-react';
import { Workout } from '@/models/routine';
import { aggregateWorkoutFrequency } from '@/lib/chart-data';
import ChartRangeSelect from '@/components/charts/ChartRangeSelect';
import { ChartRangePreset, filterWorkoutsByRange, monthsBackForRange } from '@/lib/chart-range';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

interface WorkoutFrequencyChartProps {
  workouts: Workout[];
  isLoading: boolean;
}

export default function WorkoutFrequencyChart({ workouts, isLoading }: WorkoutFrequencyChartProps) {
  const t = useTranslations('ClientDashboard');
  const locale = useLocale();
  const [rangePreset, setRangePreset] = useState<ChartRangePreset>('180d');
  const chartConfig = {
    count: {
      label: t('workouts_label'),
      color: 'var(--color-chart-1)',
    },
  };
  const filteredWorkouts = useMemo(
    () => filterWorkoutsByRange(workouts, rangePreset),
    [workouts, rangePreset],
  );
  const data = useMemo(
    () => aggregateWorkoutFrequency(filteredWorkouts, monthsBackForRange(rangePreset), locale),
    [filteredWorkouts, rangePreset, locale],
  );

  const hasData = data.some((d) => d.count > 0);

  return (
    <div className="rounded-lg bg-card border border-border/50 p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 h-6 w-1 shrink-0 rounded-full bg-gradient-to-b from-primary to-teal-accent" />
          <div className="min-w-0">
            <h3 className="text-lg font-light text-foreground">{t('workout_frequency')}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t('workout_frequency_desc')}</p>
          </div>
        </div>
        <ChartRangeSelect
          value={rangePreset}
          onChange={setRangePreset}
          options={['90d', '180d', '365d']}
          labels={{
            '30d': t('strength_range_30d'),
            '90d': t('strength_range_90d'),
            '180d': t('strength_range_180d'),
            '365d': t('strength_range_365d'),
          }}
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
        </div>
      ) : !hasData ? (
        <div className="flex flex-col items-center justify-center h-64">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <BarChart3 className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-light text-foreground">{t('no_chart_data')}</p>
          <p className="text-xs text-muted-foreground">{t('no_chart_data_description')}</p>
        </div>
      ) : (
        <ChartContainer id="workout-frequency" config={chartConfig} className="h-64 w-full">
          <BarChart data={data} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              interval={0}
              tick={{ fontSize: 12 }}
            />
            <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={30} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      )}
    </div>
  );
}
