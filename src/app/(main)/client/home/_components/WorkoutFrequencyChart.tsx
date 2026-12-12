'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Loader2, BarChart3 } from 'lucide-react';
import { Workout } from '@/models/routine';
import { aggregateWorkoutFrequency } from '../_utils/chart-data';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

interface WorkoutFrequencyChartProps {
  workouts: Workout[];
  isLoading: boolean;
}

const chartConfig = {
  count: {
    label: 'Workouts',
    color: 'var(--color-chart-1)',
  },
};

export default function WorkoutFrequencyChart({ workouts, isLoading }: WorkoutFrequencyChartProps) {
  const t = useTranslations('ClientDashboard');
  const data = useMemo(() => aggregateWorkoutFrequency(workouts), [workouts]);

  const hasData = data.some((d) => d.count > 0);

  return (
    <div className="rounded-lg bg-card border border-border/50 p-6">
      <div className="flex items-center gap-3 mb-1">
        <div className="w-1 h-6 rounded-full bg-gradient-to-b from-primary to-teal-accent" />
        <h3 className="text-lg font-light text-foreground">{t('workout_frequency')}</h3>
      </div>
      <p className="text-sm text-muted-foreground mb-4 ml-4">{t('workout_frequency_desc')}</p>

      {isLoading ? (
        <div className="flex items-center justify-center h-56">
          <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
        </div>
      ) : !hasData ? (
        <div className="flex flex-col items-center justify-center h-56">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <BarChart3 className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-light text-foreground">{t('no_chart_data')}</p>
          <p className="text-xs text-muted-foreground">{t('no_chart_data_description')}</p>
        </div>
      ) : (
        <ChartContainer id="workout-frequency" config={chartConfig} className="h-56 w-full">
          <BarChart data={data} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={30} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      )}
    </div>
  );
}
