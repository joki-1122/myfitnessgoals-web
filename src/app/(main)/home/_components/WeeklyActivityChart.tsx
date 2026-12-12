'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts';
import { Activity } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { WorkoutActivity } from '@/models/dashboard';
import ChartRangeSelect from '@/components/charts/ChartRangeSelect';
import { ChartRangePreset, PRESET_WEEKS, getISOWeek } from '@/lib/chart-range';

interface WeekBucket {
  week: string;
  dateRange: string;
  workouts: number;
}

function buildWeeklyData(
  activity: WorkoutActivity | null,
  locale: string,
  weeks: number,
): WeekBucket[] {
  if (!activity) return [];

  const dateMap = new Map(activity.daily_breakdown.map((d) => [d.date, d.workout_count]));
  const today = new Date();
  const fmt = (d: Date) => d.toLocaleDateString(locale, { month: 'short', day: 'numeric' });

  return Array.from({ length: weeks }, (_, i) => {
    const weekStart = new Date(today);
    const day = weekStart.getDay();
    weekStart.setDate(weekStart.getDate() - (day === 0 ? 6 : day - 1) - (weeks - 1 - i) * 7);
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    let total = 0;
    for (let d = 0; d < 7; d++) {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + d);
      total += dateMap.get(date.toISOString().split('T')[0]) ?? 0;
    }

    return {
      week: `W${getISOWeek(weekStart)}`,
      dateRange: `${fmt(weekStart)} – ${fmt(weekEnd)}`,
      workouts: total,
    };
  });
}

function CustomTooltip({
  active,
  payload,
  workoutsLabel,
}: {
  active?: boolean;
  payload?: { payload: WeekBucket; value: number }[];
  workoutsLabel: string;
}) {
  if (!active || !payload?.length) return null;
  const { dateRange, workouts } = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-subtle text-xs">
      <p className="text-muted-foreground mb-1">{dateRange}</p>
      <p className="font-normal text-foreground">
        {workouts} {workoutsLabel}
      </p>
    </div>
  );
}

interface WeeklyActivityChartProps {
  activity: WorkoutActivity | null;
  isLoading: boolean;
  t: (key: string, values?: Record<string, number | string>) => string;
  locale: string;
}

export function WeeklyActivityChart({ activity, isLoading, t, locale }: WeeklyActivityChartProps) {
  const tChart = useTranslations('ClientDashboard');
  const [rangePreset, setRangePreset] = useState<ChartRangePreset>('30d');

  const chartConfig: ChartConfig = {
    workouts: { label: t('workouts'), color: 'var(--color-chart-1)' },
  };

  if (isLoading) {
    return (
      <div className="rounded-xl bg-card border border-border/60 p-6">
        <div className="flex items-center justify-between mb-4">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-7 w-28 rounded-lg" />
        </div>
        <Skeleton className="h-[180px] w-full rounded-lg" />
      </div>
    );
  }

  const weeks = PRESET_WEEKS[rangePreset];
  const chartData = buildWeeklyData(activity, locale, weeks);
  const totalWorkouts = chartData.reduce((sum, d) => sum + d.workouts, 0);
  const isEmpty = chartData.every((d) => d.workouts === 0);

  return (
    <div className="rounded-xl bg-card border border-border/60 p-6 flex flex-col">
      <div className="flex items-start justify-between gap-3 mb-1">
        <h3 className="text-[15px] font-medium text-foreground">{t('workout_activity')}</h3>
        <ChartRangeSelect
          value={rangePreset}
          onChange={setRangePreset}
          options={['7d', '14d', '30d', '90d']}
          labels={{
            '7d': tChart('muscle_range_7d'),
            '14d': tChart('muscle_range_14d'),
            '30d': tChart('strength_range_30d'),
            '90d': tChart('strength_range_90d'),
          }}
        />
      </div>

      <div className="flex items-center gap-4 mb-4">
        <p className="text-sm text-muted-foreground">{t('workout_activity_desc')}</p>
        {totalWorkouts > 0 && (
          <span className="text-xs text-muted-foreground tabular-nums ml-auto">
            {t('total_workouts_28d', { count: totalWorkouts })}
          </span>
        )}
      </div>

      {isEmpty ? (
        <div className="flex-1 flex flex-col items-center justify-center min-h-[180px] rounded-lg border border-dashed border-border/60 p-6">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center mb-3">
            <Activity className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground">{t('no_recent_activity')}</p>
          <p className="text-xs text-muted-foreground">{t('no_recent_activity_desc')}</p>
        </div>
      ) : (
        <ChartContainer config={chartConfig} className="!aspect-auto flex-1 min-h-[180px] w-full">
          <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="week"
              tickLine={false}
              axisLine={false}
              tickMargin={6}
              fontSize={10}
              tick={{ fill: 'var(--muted-foreground)' }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              fontSize={10}
              tick={{ fill: 'var(--muted-foreground)' }}
            />
            <Tooltip
              content={<CustomTooltip workoutsLabel={t('workouts')} />}
              cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
            />
            <Bar dataKey="workouts" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      )}
    </div>
  );
}
