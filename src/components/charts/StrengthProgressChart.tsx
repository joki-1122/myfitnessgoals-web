'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLocale } from 'next-intl';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, ReferenceArea } from 'recharts';
import { Check, ChevronsUpDown, Dumbbell, Loader2 } from 'lucide-react';
import { StrengthProgressSeries } from '@/models/analytics';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import ChartRangeSelect from '@/components/charts/ChartRangeSelect';
import { ChartRangePreset } from '@/lib/chart-range';
import { cn } from '@/lib/utils';

export type StrengthRangePreset = ChartRangePreset;

interface DeloadPeriod {
  period_start: string;
  period_end: string;
}

interface StrengthProgressChartProps {
  strengthProgress: StrengthProgressSeries[];
  isLoading: boolean;
  t: (key: string) => string;
  rangePreset: StrengthRangePreset;
  onRangePresetChange: (preset: StrengthRangePreset) => void;
  deloadPeriods?: DeloadPeriod[];
}

export default function StrengthProgressChart({
  strengthProgress,
  isLoading,
  t,
  rangePreset,
  onRangePresetChange,
  deloadPeriods,
}: StrengthProgressChartProps) {
  const locale = useLocale();
  const [exercisePickerOpen, setExercisePickerOpen] = useState(false);
  const chartConfig = useMemo(
    () => ({
      top_load_kg: {
        label: t('strength_top_set_label'),
        color: 'var(--color-chart-1)',
      },
    }),
    [t],
  );
  // Only exercises that have at least one kg-based point
  const series = useMemo(
    () => strengthProgress.filter((s) => s.points?.some((p) => p.top_load_kg != null)),
    [strengthProgress],
  );

  // Default to the heaviest exercise (highest recent top_load_kg)
  const defaultId = useMemo(() => {
    if (series.length === 0) return '';
    return [...series].sort((a, b) => {
      const latestA = [...a.points].reverse().find((p) => p.top_load_kg != null)?.top_load_kg ?? 0;
      const latestB = [...b.points].reverse().find((p) => p.top_load_kg != null)?.top_load_kg ?? 0;
      return latestB - latestA;
    })[0].exercise_template_id;
  }, [series]);

  const [selectedId, setSelectedId] = useState<string>('');

  useEffect(() => {
    if (selectedId && !series.some((item) => item.exercise_template_id === selectedId)) {
      setSelectedId('');
    }
  }, [selectedId, series]);

  const activeId = selectedId || defaultId;
  const activeSeries = series.find((s) => s.exercise_template_id === activeId);

  const chartData = useMemo(() => {
    if (!activeSeries) return [];
    return activeSeries.points
      .filter((p) => p.top_load_kg != null)
      .map((p) => {
        const d = new Date(p.period_start);
        return {
          date: d.toLocaleDateString(locale, { month: 'short', day: 'numeric' }),
          dateLabel: d.toLocaleDateString(locale, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          isoDate: p.period_start.slice(0, 10),
          top_load_kg: p.top_load_kg,
        };
      });
  }, [activeSeries, locale]);

  const deloadAreas = useMemo(() => {
    if (!deloadPeriods?.length) return [];
    return deloadPeriods.flatMap((p) => {
      const start = p.period_start.slice(0, 10);
      const end = p.period_end.slice(0, 10);
      const inPeriod = chartData.filter((d) => d.isoDate >= start && d.isoDate <= end);
      if (!inPeriod.length) return [];
      return [{ x1: inPeriod[0].date, x2: inPeriod[inPeriod.length - 1].date }];
    });
  }, [chartData, deloadPeriods]);

  return (
    <div className="rounded-lg bg-card border border-border/50 p-6">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 h-6 w-1 shrink-0 rounded-full bg-gradient-to-b from-error to-warning" />
          <div className="min-w-0">
            <h3 className="text-lg font-light text-foreground">{t('strength_progress_title')}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t('strength_progress_desc')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 lg:shrink-0">
          <ChartRangeSelect
            value={rangePreset}
            onChange={onRangePresetChange}
            labels={{
              '30d': t('strength_range_30d'),
              '90d': t('strength_range_90d'),
              '180d': t('strength_range_180d'),
              '365d': t('strength_range_365d'),
            }}
            className="h-9 w-[112px] shrink-0 text-xs"
          />
          <Popover open={exercisePickerOpen} onOpenChange={setExercisePickerOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={exercisePickerOpen}
                className="h-9 min-w-0 max-w-[220px] flex-1 justify-between font-normal text-sm sm:max-w-[240px]"
              >
                <span className={cn('truncate', !activeSeries && 'text-muted-foreground')}>
                  {activeSeries?.exercise_name ?? t('strength_exercise_placeholder')}
                </span>
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[280px] p-0" align="end">
              <Command>
                <CommandInput placeholder={t('strength_exercise_search_placeholder')} />
                <CommandList>
                  <CommandEmpty>{t('strength_exercise_search_empty')}</CommandEmpty>
                  <CommandGroup>
                    {series.map((item) => (
                      <CommandItem
                        key={item.exercise_template_id}
                        value={`${item.exercise_name} ${item.exercise_template_id}`}
                        onSelect={() => {
                          setSelectedId(item.exercise_template_id);
                          setExercisePickerOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            'mr-2 h-4 w-4',
                            item.exercise_template_id === activeId ? 'opacity-100' : 'opacity-0',
                          )}
                        />
                        <span className="truncate">{item.exercise_name}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
        </div>
      ) : chartData.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <Dumbbell className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-light text-foreground">{t('no_chart_data')}</p>
          <p className="text-xs text-muted-foreground">{t('no_chart_data_description')}</p>
        </div>
      ) : chartData.length === 1 ? (
        <div className="flex flex-col items-center justify-center h-64 gap-2">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            {t('strength_current_pr')}
          </p>
          <p className="text-4xl font-normal text-foreground tabular-nums">
            {chartData[0].top_load_kg}
            <span className="text-xl font-normal text-muted-foreground ml-1">kg</span>
          </p>
          <p className="text-xs text-muted-foreground">{chartData[0].date}</p>
          <p className="text-xs text-muted-foreground mt-2">{t('strength_need_more_sessions')}</p>
        </div>
      ) : (
        <ChartContainer id="strength-progress" config={chartConfig} className="h-64 w-full">
          <AreaChart data={chartData} accessibilityLayer>
            <defs>
              <linearGradient id="strengthFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-top_load_kg)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--color-top_load_kg)" stopOpacity={0.05} />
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
              width={50}
              tickFormatter={(v) => `${v}kg`}
              domain={['auto', 'auto']}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent labelFormatter={(_, p) => p?.[0]?.payload?.dateLabel ?? ''} />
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
              dataKey="top_load_kg"
              type="monotone"
              fill="url(#strengthFill)"
              stroke="var(--color-top_load_kg)"
              strokeWidth={2}
              dot={{ r: 3, fill: 'var(--color-top_load_kg)' }}
            />
          </AreaChart>
        </ChartContainer>
      )}
    </div>
  );
}
