'use client';

import { useCallback, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useTheme } from 'next-themes';
import { useTranslations } from 'next-intl';
import { Loader2, Layers, ChevronDown, ChevronUp } from 'lucide-react';
import type { IMuscleStats } from 'react-body-highlighter';
import { Workout } from '@/models/routine';
import { aggregateMuscleBreakdown } from '@/lib/chart-data';
import { buildMuscleHeatmapData, HIGHLIGHTER_TO_APP } from '@/lib/muscle-mapping';
import ChartRangeSelect from '@/components/charts/ChartRangeSelect';
import { ChartRangePreset, filterWorkoutsByRange } from '@/lib/chart-range';

const Model = dynamic(() => import('react-body-highlighter'), { ssr: false });

const GRADIENT_COLORS = {
  light: ['#dcefdc', '#67b8e8', '#0e5d8f', '#0a4e78', '#0b3554'],
  dark: ['#18222c', '#22313d', '#67b8e8', '#16b8b0', '#62e3da'],
} as const;

const BODY_COLOR = {
  light: '#c8d4de',
  dark: '#4a6070',
} as const;

interface ExerciseBreakdownChartProps {
  workouts: Workout[];
  isLoading: boolean;
}

export default function ExerciseBreakdownChart({
  workouts,
  isLoading,
}: ExerciseBreakdownChartProps) {
  const t = useTranslations('ClientDashboard');
  const tShared = useTranslations();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const gradientColors = isDark ? GRADIENT_COLORS.dark : GRADIENT_COLORS.light;
  const bodyColor = isDark ? BODY_COLOR.dark : BODY_COLOR.light;

  const [rangePreset, setRangePreset] = useState<ChartRangePreset>('90d');
  const filteredWorkouts = useMemo(
    () => filterWorkoutsByRange(workouts, rangePreset),
    [workouts, rangePreset],
  );
  const data = useMemo(() => aggregateMuscleBreakdown(filteredWorkouts), [filteredWorkouts]);

  const heatmapData = useMemo(() => buildMuscleHeatmapData(data), [data]);
  const maxScore = data[0]?.totalScore ?? 1;

  const [showAll, setShowAll] = useState(false);
  const [clickedInfo, setClickedInfo] = useState<{ label: string; hits: number } | null>(null);
  const handleMuscleClick = useCallback(
    (stats: IMuscleStats) => {
      const appMuscle = HIGHLIGHTER_TO_APP[stats.muscle];
      if (!appMuscle) return;
      const item = data.find((d) => d.muscle === appMuscle);
      if (!item) return;
      setClickedInfo({ label: tShared(appMuscle), hits: Math.round(item.totalScore) });
      setTimeout(() => setClickedInfo(null), 2000);
    },
    [data, tShared],
  );

  return (
    <div className="rounded-lg bg-card border border-border/50 p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 h-6 w-1 shrink-0 rounded-full bg-gradient-to-b from-primary to-teal-accent" />
          <div className="min-w-0">
            <h3 className="text-lg font-light text-foreground">{t('exercise_breakdown')}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t('exercise_breakdown_desc')}</p>
          </div>
        </div>
        <ChartRangeSelect
          value={rangePreset}
          onChange={setRangePreset}
          options={['7d', '14d', '30d', '90d', '180d', '365d']}
          labels={{
            '7d': t('muscle_range_7d'),
            '14d': t('muscle_range_14d'),
            '30d': t('strength_range_30d'),
            '90d': t('strength_range_90d'),
            '180d': t('strength_range_180d'),
            '365d': t('strength_range_365d'),
          }}
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-56">
          <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-56">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <Layers className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-light text-foreground">{t('no_chart_data')}</p>
          <p className="text-xs text-muted-foreground">{t('no_chart_data_description')}</p>
        </div>
      ) : (
        <div className="flex gap-5 items-start">
          {/* Left: body models + legend */}
          <div className="shrink-0">
            <div className="flex gap-2 rounded-xl bg-muted/60 px-3 py-2">
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[10px] text-muted-foreground/70">
                  {t('muscle_front_view')}
                </span>
                <Model
                  type="anterior"
                  data={heatmapData}
                  highlightedColors={[...gradientColors]}
                  bodyColor={bodyColor}
                  style={{ width: '85px', cursor: 'pointer' }}
                  onClick={handleMuscleClick}
                />
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[10px] text-muted-foreground/70">
                  {t('muscle_back_view')}
                </span>
                <Model
                  type="posterior"
                  data={heatmapData}
                  highlightedColors={[...gradientColors]}
                  bodyColor={bodyColor}
                  style={{ width: '85px', cursor: 'pointer' }}
                  onClick={handleMuscleClick}
                />
              </div>
            </div>
            {/* Gradient legend */}
            <div className="flex items-center justify-center gap-1.5 mt-2">
              <span className="text-[10px] text-muted-foreground">{t('muscle_low_label')}</span>
              <div className="flex gap-0.5">
                {gradientColors.map((c) => (
                  <div key={c} style={{ backgroundColor: c }} className="w-3.5 h-1.5 rounded-sm" />
                ))}
              </div>
              <span className="text-[10px] text-muted-foreground">{t('muscle_high_label')}</span>
            </div>
            {/* Click feedback */}
            <div className="h-4 flex items-center justify-center mt-1">
              {clickedInfo ? (
                <span className="text-[11px] font-normal text-foreground animate-in fade-in duration-150">
                  {clickedInfo.label} · {clickedInfo.hits}
                </span>
              ) : (
                <span className="text-[10px] text-muted-foreground/60">
                  {t('muscle_scoring_note')}
                </span>
              )}
            </div>
          </div>

          {/* Right: ranked muscle list */}
          <div className="flex-1 min-w-0 pt-4">
            <div className="space-y-1.5">
              {(showAll ? data : data.slice(0, 9)).map((item) => (
                <div key={item.muscle} className="flex items-center gap-2">
                  <span className="text-[11px] text-foreground w-20 shrink-0 truncate">
                    {tShared(item.muscle)}
                  </span>
                  <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${(item.totalScore / maxScore) * 100}%`,
                        backgroundColor: gradientColors[item.level - 1],
                      }}
                    />
                  </div>
                  <span className="text-[11px] tabular-nums text-muted-foreground w-4 text-right">
                    {Math.round(item.totalScore)}
                  </span>
                </div>
              ))}
            </div>
            {data.length > 9 && (
              <button
                onClick={() => setShowAll((v) => !v)}
                className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors mx-auto"
              >
                {showAll ? (
                  <>
                    <ChevronUp className="w-3 h-3" />
                    {t('muscle_show_less')}
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3 h-3" />
                    {t('muscle_show_more', { count: data.length - 9 })}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
