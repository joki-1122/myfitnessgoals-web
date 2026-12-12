'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { Pie, PieChart, Cell } from 'recharts';
import { Loader2, PieChart as PieChartIcon } from 'lucide-react';
import { Workout } from '@/models/routine';
import { aggregateExerciseBreakdown } from '../_utils/chart-data';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';

interface ExerciseBreakdownChartProps {
  workouts: Workout[];
  isLoading: boolean;
}

export default function ExerciseBreakdownChart({
  workouts,
  isLoading,
}: ExerciseBreakdownChartProps) {
  const t = useTranslations('ClientDashboard');
  const data = useMemo(
    () => aggregateExerciseBreakdown(workouts, t('other_exercises')),
    [workouts, t],
  );

  const chartConfig = useMemo(() => {
    const config: Record<string, { label: string; color?: string }> = {};
    for (const item of data) {
      config[item.name] = {
        label: item.name,
        color: item.fill,
      };
    }
    return config;
  }, [data]);

  return (
    <div className="rounded-lg bg-card border border-border/50 p-6">
      <div className="flex items-center gap-3 mb-1">
        <div className="w-1 h-6 rounded-full bg-gradient-to-b from-primary to-teal-accent" />
        <h3 className="text-lg font-light text-foreground">{t('exercise_breakdown')}</h3>
      </div>
      <p className="text-sm text-muted-foreground mb-4 ml-4">{t('exercise_breakdown_desc')}</p>

      {isLoading ? (
        <div className="flex items-center justify-center h-56">
          <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-56">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <PieChartIcon className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-light text-foreground">{t('no_chart_data')}</p>
          <p className="text-xs text-muted-foreground">{t('no_chart_data_description')}</p>
        </div>
      ) : (
        <ChartContainer id="exercise-breakdown" config={chartConfig} className="h-56 w-full">
          <PieChart accessibilityLayer>
            <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
            <Pie
              data={data}
              dataKey="count"
              nameKey="name"
              innerRadius={50}
              outerRadius={80}
              strokeWidth={2}
              stroke="var(--background)"
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Pie>
            <ChartLegend content={<ChartLegendContent nameKey="name" />} />
          </PieChart>
        </ChartContainer>
      )}
    </div>
  );
}
