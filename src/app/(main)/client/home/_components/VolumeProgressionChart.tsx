'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Loader2, TrendingUp } from 'lucide-react';
import { Workout } from '@/models/routine';
import { aggregateVolumeProgression } from '../_utils/chart-data';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

interface VolumeProgressionChartProps {
  workouts: Workout[];
  isLoading: boolean;
}

const chartConfig = {
  volumeKg: {
    label: 'Volume (kg)',
    color: 'var(--color-chart-2)',
  },
};

export default function VolumeProgressionChart({
  workouts,
  isLoading,
}: VolumeProgressionChartProps) {
  const t = useTranslations('ClientDashboard');
  const data = useMemo(() => aggregateVolumeProgression(workouts), [workouts]);

  return (
    <div className="rounded-lg bg-card border border-border/50 p-6">
      <div className="flex items-center gap-3 mb-1">
        <div className="w-1 h-6 rounded-full bg-gradient-to-b from-success to-teal-accent" />
        <h3 className="text-lg font-light text-foreground">{t('volume_progression')}</h3>
      </div>
      <p className="text-sm text-muted-foreground mb-4 ml-4">{t('volume_progression_desc')}</p>

      {isLoading ? (
        <div className="flex items-center justify-center h-56">
          <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
        </div>
      ) : data.length < 2 ? (
        <div className="flex flex-col items-center justify-center h-56">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <TrendingUp className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-light text-foreground">{t('no_chart_data')}</p>
          <p className="text-xs text-muted-foreground">{t('no_chart_data_description')}</p>
        </div>
      ) : (
        <ChartContainer id="volume-progression" config={chartConfig} className="h-56 w-full">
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
            <YAxis tickLine={false} axisLine={false} width={45} tickFormatter={(v) => `${v}kg`} />
            <ChartTooltip content={<ChartTooltipContent />} />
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
