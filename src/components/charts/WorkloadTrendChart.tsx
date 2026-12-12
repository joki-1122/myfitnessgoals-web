'use client';

import { useMemo } from 'react';
import { useLocale } from 'next-intl';
import { Line, LineChart, CartesianGrid, XAxis, YAxis, ReferenceArea } from 'recharts';
import { Loader2, Activity } from 'lucide-react';
import { WorkloadBucket } from '@/models/analytics';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

interface WorkloadTrendChartProps {
  workload: WorkloadBucket[];
  isLoading: boolean;
  t: (key: string) => string;
}

export default function WorkloadTrendChart({ workload, isLoading, t }: WorkloadTrendChartProps) {
  const locale = useLocale();
  const chartConfig = {
    session_load: {
      label: t('session_load'),
      color: 'var(--color-chart-1)',
    },
    rolling_baseline: {
      label: t('baseline'),
      color: 'var(--color-chart-5)',
    },
  };
  const data = useMemo(
    () =>
      workload.map((b) => ({
        date: new Date(b.period_start).toLocaleDateString(locale, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        session_load: Math.round(b.session_load),
        rolling_baseline: Math.round(b.rolling_baseline),
        isDeload: b.is_deload ?? false,
      })),
    [workload, locale],
  );

  return (
    <div className="rounded-lg bg-card border border-border/50 p-6">
      <div className="flex items-center gap-3 mb-1">
        <div className="w-1 h-6 rounded-full bg-gradient-to-b from-warning to-teal-accent" />
        <h3 className="text-lg font-light text-foreground">{t('workload_trend')}</h3>
      </div>
      <p className="text-sm text-muted-foreground mb-4 ml-4">{t('workload_trend_desc')}</p>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
        </div>
      ) : data.length < 2 || !data.some((d) => d.session_load > 0) ? (
        <div className="flex flex-col items-center justify-center h-64">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <Activity className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-light text-foreground">{t('no_chart_data')}</p>
          <p className="text-xs text-muted-foreground">{t('no_chart_data_description')}</p>
        </div>
      ) : (
        <ChartContainer id="workload-trend" config={chartConfig} className="h-64 w-full">
          <LineChart data={data} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              interval="preserveStartEnd"
            />
            <YAxis tickLine={false} axisLine={false} width={40} />
            <ChartTooltip content={<ChartTooltipContent />} />
            {data
              .filter((d) => d.isDeload)
              .map((d) => (
                <ReferenceArea
                  key={d.date}
                  x1={d.date}
                  x2={d.date}
                  fill="rgb(245,158,11)"
                  fillOpacity={0.12}
                  stroke="none"
                />
              ))}
            <Line
              dataKey="session_load"
              type="monotone"
              stroke="var(--color-session_load)"
              strokeWidth={2}
              dot={false}
            />
            <Line
              dataKey="rolling_baseline"
              type="monotone"
              stroke="var(--color-rolling_baseline)"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
            />
          </LineChart>
        </ChartContainer>
      )}
    </div>
  );
}
