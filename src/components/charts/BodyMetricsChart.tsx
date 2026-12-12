'use client';

import { useMemo, useState } from 'react';
import { useLocale } from 'next-intl';
import { Line, LineChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { AlertCircle, Loader2, Scale } from 'lucide-react';
import { BodyMetricEntry } from '@/models/analytics';
import ChartRangeSelect from '@/components/charts/ChartRangeSelect';
import { ChartRangePreset, filterBodyMetricsByRange } from '@/lib/chart-range';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type BodyMetricType = 'weight' | 'waist' | 'hip' | 'body_fat';

const METRIC_COLORS: Record<BodyMetricType, string> = {
  weight: 'var(--color-chart-3)',
  waist: 'var(--color-chart-1)',
  hip: 'var(--color-chart-2)',
  body_fat: 'var(--color-chart-4)',
};

const METRIC_UNITS: Record<BodyMetricType, string> = {
  weight: 'kg',
  waist: 'cm',
  hip: 'cm',
  body_fat: '%',
};

function getMetricValue(m: BodyMetricEntry, type: BodyMetricType): number | null {
  switch (type) {
    case 'weight':
      return m.weight_in_grams ? Math.round(m.weight_in_grams / 100) / 10 : null;
    case 'waist':
      return m.waist_millimeters ? Math.round(m.waist_millimeters / 10) : null;
    case 'hip':
      return m.hip_millimeters ? Math.round(m.hip_millimeters / 10) : null;
    case 'body_fat':
      return m.body_fat_percent != null ? Math.round(m.body_fat_percent * 10) / 10 : null;
  }
}

interface BodyMetricsChartProps {
  metrics: BodyMetricEntry[];
  isLoading: boolean;
  isError?: boolean;
  t: (key: string) => string;
}

export default function BodyMetricsChart({
  metrics,
  isLoading,
  isError,
  t,
}: BodyMetricsChartProps) {
  const locale = useLocale();
  const [rangePreset, setRangePreset] = useState<ChartRangePreset>('90d');
  const [selectedMetric, setSelectedMetric] = useState<BodyMetricType>('weight');

  const availableMetrics = useMemo<BodyMetricType[]>(() => {
    const types: BodyMetricType[] = ['weight', 'waist', 'hip', 'body_fat'];
    return types.filter((type) => metrics.some((m) => getMetricValue(m, type) !== null));
  }, [metrics]);

  const activeMetric: BodyMetricType = availableMetrics.includes(selectedMetric)
    ? selectedMetric
    : (availableMetrics[0] ?? 'weight');

  const filteredMetrics = useMemo(
    () => filterBodyMetricsByRange(metrics, rangePreset),
    [metrics, rangePreset],
  );

  const unit = METRIC_UNITS[activeMetric];
  const color = METRIC_COLORS[activeMetric];

  const data = useMemo(() => {
    return [...filteredMetrics]
      .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime())
      .map((m) => ({
        date: new Date(m.recorded_at).toLocaleDateString(locale, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        value: getMetricValue(m, activeMetric),
      }))
      .filter((d) => d.value !== null);
  }, [filteredMetrics, activeMetric, locale]);

  const metricLabels: Record<BodyMetricType, string> = {
    weight: t('body_metrics_weight'),
    waist: t('body_metrics_waist'),
    hip: t('body_metrics_hip'),
    body_fat: t('body_metrics_body_fat'),
  };

  const chartConfig = useMemo(
    () => ({
      value: { label: `${metricLabels[activeMetric]} (${unit})`, color },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeMetric, unit, color],
  );

  return (
    <div className="rounded-lg bg-card border border-border/50 p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 h-6 w-1 shrink-0 rounded-full bg-gradient-to-b from-primary to-info" />
          <div className="min-w-0">
            <h3 className="text-lg font-light text-foreground">{t('body_metrics_title')}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t('body_metrics_desc')}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {availableMetrics.length > 1 && (
            <Select
              value={activeMetric}
              onValueChange={(v) => setSelectedMetric(v as BodyMetricType)}
            >
              <SelectTrigger className="h-9 w-[112px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {availableMetrics.map((m) => (
                  <SelectItem key={m} value={m}>
                    {metricLabels[m]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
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
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-56">
          <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center h-56">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <AlertCircle className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-light text-foreground">{t('no_chart_data_error')}</p>
          <p className="text-xs text-muted-foreground">{t('no_chart_data_error_description')}</p>
        </div>
      ) : data.length < 2 ? (
        <div className="flex flex-col items-center justify-center h-56">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Scale className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-light text-foreground">{t('no_chart_data')}</p>
          <p className="text-xs text-muted-foreground">
            {t('no_chart_data_body_metrics_description')}
          </p>
        </div>
      ) : (
        <ChartContainer id="body-metrics" config={chartConfig} className="h-56 w-full">
          <LineChart data={data} accessibilityLayer>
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
              width={45}
              tickFormatter={(v) => `${v}${unit}`}
              domain={['dataMin - 1', 'dataMax + 1']}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Line
              dataKey="value"
              type="monotone"
              stroke="var(--color-value)"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ChartContainer>
      )}
    </div>
  );
}
