'use client';

import { useMemo, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Bar, BarChart, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Loader2, CalendarDays } from 'lucide-react';
import { Workout } from '@/models/routine';
import { ChartContainer } from '@/components/ui/chart';
import ChartRangeSelect from '@/components/charts/ChartRangeSelect';
import {
  ChartRangePreset,
  PRESET_WEEKS,
  getISOWeek,
  filterWorkoutsByRange,
} from '@/lib/chart-range';

interface WeekBucket {
  week: string;
  dateRange: string;
  workouts: number;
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

interface TrainingConsistencyChartProps {
  workouts: Workout[];
  isLoading: boolean;
}

export default function TrainingConsistencyChart({
  workouts,
  isLoading,
}: TrainingConsistencyChartProps) {
  const t = useTranslations('ClientDashboard');
  const locale = useLocale();
  const [rangePreset, setRangePreset] = useState<ChartRangePreset>('90d');

  const chartConfig = useMemo(
    () => ({ workouts: { label: t('workouts_label'), color: 'var(--color-chart-1)' } }),
    [t],
  );

  const data = useMemo((): WeekBucket[] => {
    const weeks = PRESET_WEEKS[rangePreset];
    const now = new Date();
    const fmt = (d: Date) =>
      d.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' });

    // Build buckets
    const buckets: { week: string; dateRange: string; start: Date; workouts: number }[] = [];
    for (let i = weeks - 1; i >= 0; i--) {
      const weekStart = new Date(now);
      const day = weekStart.getDay();
      weekStart.setDate(weekStart.getDate() - (day === 0 ? 6 : day - 1) - i * 7);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      buckets.push({
        week: `W${getISOWeek(weekStart)}`,
        dateRange: `${fmt(weekStart)} – ${fmt(weekEnd)}`,
        start: weekStart,
        workouts: 0,
      });
    }

    // Use same filter + same date field as WorkoutFrequencyChart
    const filtered = filterWorkoutsByRange(workouts, rangePreset);
    for (const workout of filtered) {
      const raw = workout.start_time || workout.created_at;
      if (!raw) continue;
      const ts = new Date(raw).getTime();
      for (let i = buckets.length - 1; i >= 0; i--) {
        if (ts >= buckets[i].start.getTime()) {
          buckets[i].workouts++;
          break;
        }
      }
    }

    return buckets.map(({ week, dateRange, workouts }) => ({ week, dateRange, workouts }));
  }, [workouts, rangePreset, locale]);

  const isEmpty = data.every((d) => d.workouts === 0);

  return (
    <div className="rounded-lg bg-card border border-border/50 p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 h-6 w-1 shrink-0 rounded-full bg-gradient-to-b from-info to-primary" />
          <div className="min-w-0">
            <h3 className="text-lg font-light text-foreground">{t('training_consistency')}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t('training_consistency_desc')}</p>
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
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
        </div>
      ) : isEmpty ? (
        <div className="flex flex-col items-center justify-center h-64">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <CalendarDays className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-light text-foreground">{t('no_chart_data')}</p>
          <p className="text-xs text-muted-foreground">{t('no_chart_data_description')}</p>
        </div>
      ) : (
        <ChartContainer id="training-consistency" config={chartConfig} className="h-64 w-full">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="week"
              tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={<CustomTooltip workoutsLabel={t('workouts_label')} />}
              cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
            />
            <Bar dataKey="workouts" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      )}
    </div>
  );
}
