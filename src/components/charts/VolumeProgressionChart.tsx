'use client';

import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, ReferenceArea } from 'recharts';
import { Loader2, TrendingUp } from 'lucide-react';
import { Workout } from '@/models/routine';
import { aggregateVolumeProgression } from '@/lib/chart-data';
import ChartRangeSelect from '@/components/charts/ChartRangeSelect';
import { ChartRangePreset, filterWorkoutsByRange } from '@/lib/chart-range';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

interface DeloadPeriod {
  period_start: string;
  period_end: string;
}

interface VolumeProgressionChartProps {
  workouts: Workout[];
  isLoading: boolean;
  deloadPeriods?: DeloadPeriod[];
}

export default function VolumeProgressionChart({
  workouts,
  isLoading,
  deloadPeriods,
}: VolumeProgressionChartProps) {
  const t = useTranslations('ClientDashboard');
  const locale = useLocale();
  const [rangePreset, setRangePreset] = useState<ChartRangePreset>('90d');
  const chartConfig = {
    volumeKg: {
      label: t('volume_label'),
      color: 'var(--color-chart-2)',
    },
  };
  const filteredWorkouts = useMemo(
    () => filterWorkoutsByRange(workouts, rangePreset),
    [workouts, rangePreset],
  );
  const data = useMemo(
    () => aggregateVolumeProgression(filteredWorkouts, locale),
    [filteredWorkouts, locale],
  );

  const deloadAreas = useMemo(() => {
    if (!deloadPeriods?.length) return [];
    return deloadPeriods.flatMap((p) => {
      const start = p.period_start.slice(0, 10);
      const end = p.period_end.slice(0, 10);
      const inPeriod = data.filter((d) => d.isoDate >= start && d.isoDate <= end);
      if (!inPeriod.length) return [];
      return [{ x1: inPeriod[0].date, x2: inPeriod[inPeriod.length - 1].date }];
    });
  }, [data, deloadPeriods]);

  return (
    <div className="rounded-lg bg-card border border-border/50 p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 h-6 w-1 shrink-0 rounded-full bg-gradient-to-b from-success to-teal-accent" />
          <div className="min-w-0">
            <h3 className="text-lg font-light text-foreground">{t('volume_progression')}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t('volume_progression_desc')}</p>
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
      ) : data.length < 2 ? (
        <div className="flex flex-col items-center justify-center h-64">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <TrendingUp className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-light text-foreground">{t('no_chart_data')}</p>
          <p className="text-xs text-muted-foreground">{t('no_chart_data_description')}</p>
        </div>
      ) : (
        <ChartContainer id="volume-progression" config={chartConfig} className="h-64 w-full">
          <AreaChart data={data} accessibilityLayer>
            <defs>
              <linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-volumeKg)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--color-volumeKg)" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              interval="preserveStartEnd"
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={55}
              tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}t` : `${v}kg`)}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(_, p) => p?.[0]?.payload?.dateLabel ?? ''}
                  labelClassName="mb-1.5"
                />
              }
            />
            {deloadAreas.map((area, i) => (
              <ReferenceArea
                key={i}
                x1={area.x1}
                x2={area.x2}
                fill="rgb(245,158,11)"
                fillOpacity={0.12}
                stroke="none"
              />
            ))}
            <Area
              dataKey="volumeKg"
              type="monotone"
              fill="url(#volumeFill)"
              stroke="var(--color-volumeKg)"
              strokeWidth={2}
            />
          </AreaChart>
        </ChartContainer>
      )}
    </div>
  );
}
