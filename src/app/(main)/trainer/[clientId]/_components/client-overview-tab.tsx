'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Dumbbell, CalendarDays, TrendingUp, Zap } from 'lucide-react';
import {
  getClientBodyMetrics,
  getClientGoalPhases,
  getClientReadiness,
  getClientTrends,
  getClientWorkouts,
  getMyBodyMetrics,
  getMyTrends,
} from '@/lib/services';
import { containerVariants, itemVariants } from '@/lib/animations';
import { aggregateStrengthProgressSeries } from '@/lib/chart-data';
import { filterWorkoutsByRange } from '@/lib/chart-range';
import { Workout } from '@/models/routine';
import {
  TrendsResponse,
  ReadinessEntry,
  BodyMetricEntry,
  GoalPhaseEntry,
} from '@/models/analytics';
import { Badge } from '@/components/ui/badge';
import { SignalCards } from '@/components/charts/SignalCards';
import { ReadinessRing } from '@/components/charts/ReadinessRing';
import WorkoutFrequencyChart from '@/components/charts/WorkoutFrequencyChart';
import VolumeProgressionChart from '@/components/charts/VolumeProgressionChart';
import ExerciseBreakdownChart from '@/components/charts/ExerciseBreakdownChart';
import WorkloadTrendChart from '@/components/charts/WorkloadTrendChart';
import StrengthProgressChart, {
  StrengthRangePreset,
} from '@/components/charts/StrengthProgressChart';
import BodyMetricsChart from '@/components/charts/BodyMetricsChart';
import TopExercisesChart from '@/components/charts/TopExercisesChart';
import ModalitySplitChart from '@/components/charts/ModalitySplitChart';
import TrainingConsistencyChart from '@/components/charts/TrainingConsistencyChart';
import { StatCard } from './stat-card';

interface ClientOverviewTabProps {
  clientId: string;
  locale: string;
  isPersonalView?: boolean;
}

const GOAL_PHASE_LABELS: Record<
  string,
  { en: string; variant: 'default' | 'secondary' | 'outline' }
> = {
  bulking: { en: 'Bulking', variant: 'default' },
  cutting: { en: 'Cutting', variant: 'secondary' },
  maintenance: { en: 'Maintenance', variant: 'outline' },
};

function isoDateDaysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
}

function todayIsoDate() {
  return new Date().toISOString().split('T')[0];
}

export function ClientOverviewTab({
  clientId,
  locale,
  isPersonalView = false,
}: ClientOverviewTabProps) {
  const t = useTranslations('ClientDetail');
  const tPersonal = useTranslations('ClientDashboard');
  const [isLoading, setIsLoading] = useState(true);
  const [trends, setTrends] = useState<TrendsResponse | null>(null);
  const [latestReadiness, setLatestReadiness] = useState<ReadinessEntry | null>(null);
  const [chartWorkouts, setChartWorkouts] = useState<Workout[]>([]);
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetricEntry[]>([]);
  const [bodyMetricsError, setBodyMetricsError] = useState(false);
  const [goalPhases, setGoalPhases] = useState<GoalPhaseEntry[]>([]);
  const [strengthRangePreset, setStrengthRangePreset] = useState<StrengthRangePreset>('90d');

  useEffect(() => {
    const from30d = isoDateDaysAgo(30);
    const from365d = isoDateDaysAgo(365);
    const today = todayIsoDate();
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

    async function fetchAllWorkouts(from: string, to: string): Promise<Workout[]> {
      const PAGE = 200;
      const all: Workout[] = [];
      let page = 1;
      while (true) {
        const res = await getClientWorkouts(clientId, locale, page, PAGE, from, to).catch(
          () => null,
        );
        const items = (res?.data as any)?.items ?? (res?.data as any)?.results ?? [];
        all.push(...items);
        const totalPages = (res?.data as any)?.total_pages ?? 1;
        if (page >= totalPages || items.length === 0) break;
        page++;
      }
      return all;
    }

    async function fetchOverview() {
      setIsLoading(true);

      const [trendsRes, readinessRes, allWorkouts, metricsRes, phasesRes] = await Promise.all([
        isPersonalView
          ? getMyTrends(locale, from30d, today, 'week', tz).catch(() => null)
          : getClientTrends(clientId, locale, from30d, today, 'week', tz).catch(() => null),
        isPersonalView
          ? Promise.resolve(null)
          : getClientReadiness(clientId, locale, undefined, undefined, 1).catch(() => null),
        fetchAllWorkouts(from365d, today),
        isPersonalView
          ? getMyBodyMetrics(locale, from365d, today).catch(() => null)
          : getClientBodyMetrics(clientId, locale, from365d, today).catch((err) => {
              if (err?.response?.status === 403) return { forbidden: true } as const;
              return null;
            }),
        isPersonalView
          ? Promise.resolve(null)
          : getClientGoalPhases(clientId, locale, today).catch(() => null),
      ]);

      if (trendsRes?.data) {
        setTrends(trendsRes.data);
      } else {
        setTrends(null);
      }

      if (readinessRes?.data) {
        const entries = Array.isArray(readinessRes.data) ? readinessRes.data : [];
        setLatestReadiness(entries[0] ?? null);
      } else {
        setLatestReadiness(null);
      }

      setChartWorkouts(allWorkouts);

      if (metricsRes && 'forbidden' in metricsRes) {
        setBodyMetrics([]);
        setBodyMetricsError(true);
      } else if (metricsRes?.data) {
        setBodyMetrics(Array.isArray(metricsRes.data) ? metricsRes.data : []);
        setBodyMetricsError(false);
      } else {
        setBodyMetrics([]);
        setBodyMetricsError(false);
      }

      if (phasesRes?.data) {
        setGoalPhases(Array.isArray(phasesRes.data) ? phasesRes.data : []);
      } else {
        setGoalPhases([]);
      }

      setIsLoading(false);
    }

    fetchOverview();
  }, [clientId, locale, isPersonalView]);

  const stats = useMemo(() => {
    if (isLoading) {
      return {
        totalWorkouts: '--',
        activeDays: '--',
        avgWorkoutsPerWeek: '--',
        avgIntensity: '--',
      };
    }

    const MIN_TS = new Date('2020-01-01').getTime();
    const since30d = Date.now() - 30 * 24 * 60 * 60 * 1000;

    const validWorkouts = chartWorkouts.filter((w) => {
      const raw = w.start_time || w.end_time || w.created_at;
      if (!raw) return false;
      const ts = new Date(raw).getTime();
      return !Number.isNaN(ts) && ts >= MIN_TS;
    });

    const inLast30d = validWorkouts.filter((w) => {
      const ts = new Date(w.start_time || w.end_time || w.created_at).getTime();
      return ts >= since30d;
    });

    const totalWorkouts = validWorkouts.length;
    const activeDays = new Set(
      inLast30d.map((w) => (w.start_time || w.end_time || w.created_at).slice(0, 10)),
    ).size;

    const rpes: number[] = [];
    for (const workout of inLast30d) {
      for (const exercise of workout.exercises ?? []) {
        for (const set of exercise.sets ?? []) {
          if (typeof set.rpe === 'number' && set.rpe > 0) {
            rpes.push(set.rpe);
          }
        }
      }
    }

    const avgIntensity = rpes.length
      ? `${(rpes.reduce((a, b) => a + b, 0) / rpes.length).toFixed(1)} / 10`
      : '--';

    const avgWorkoutsPerWeek = inLast30d.length > 0 ? (inLast30d.length / 4).toFixed(1) : '--';

    return { totalWorkouts, activeDays, avgWorkoutsPerWeek, avgIntensity };
  }, [isLoading, chartWorkouts]);

  const activePhase = goalPhases.find((phase) => !phase.ended_at);
  const derivedStrengthProgress = useMemo(
    () =>
      aggregateStrengthProgressSeries(filterWorkoutsByRange(chartWorkouts, strengthRangePreset)),
    [chartWorkouts, strengthRangePreset],
  );

  const deloadPeriods = useMemo(
    () =>
      (trends?.workload ?? [])
        .filter((b) => b.is_deload)
        .map((b) => ({ period_start: b.period_start, period_end: b.period_end })),
    [trends?.workload],
  );

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {(isLoading || (trends?.signals?.length ?? 0) > 0) && (
        <motion.div variants={itemVariants} initial={false}>
          <SignalCards
            signals={trends?.signals ?? []}
            isLoading={isLoading}
            t={isPersonalView ? tPersonal : t}
            isPersonalView={isPersonalView}
          />
        </motion.div>
      )}

      {!isPersonalView && (
        <motion.div variants={itemVariants} className="flex items-center gap-4 flex-wrap">
          <ReadinessRing entry={latestReadiness} isLoading={isLoading} t={t} />
          {activePhase && (
            <Badge
              variant={GOAL_PHASE_LABELS[activePhase.phase]?.variant ?? 'outline'}
              className="text-xs"
            >
              {t(`phase_${activePhase.phase}`)}
            </Badge>
          )}
        </motion.div>
      )}

      <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          title={t('total_workouts_stat')}
          value={stats.totalWorkouts}
          icon={Dumbbell}
          iconClassName="text-primary"
          isLoading={isLoading}
        />
        <StatCard
          title={t('active_days_stat')}
          value={stats.activeDays}
          icon={CalendarDays}
          iconClassName="text-success"
          isLoading={isLoading}
        />
        <StatCard
          title={t('avg_workouts_per_week_stat')}
          value={stats.avgWorkoutsPerWeek}
          icon={TrendingUp}
          iconClassName="text-info"
          isLoading={isLoading}
        />
        <StatCard
          title={t('avg_intensity_stat')}
          value={stats.avgIntensity}
          icon={Zap}
          iconClassName="text-warning"
          isLoading={isLoading}
        />
      </motion.div>

      {/* Frequency */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <WorkoutFrequencyChart workouts={chartWorkouts} isLoading={isLoading} />
        <TrainingConsistencyChart workouts={chartWorkouts} isLoading={isLoading} />
      </motion.div>

      {/* Volume & Progression */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <VolumeProgressionChart
          workouts={chartWorkouts}
          isLoading={isLoading}
          deloadPeriods={deloadPeriods}
        />
        <StrengthProgressChart
          strengthProgress={derivedStrengthProgress}
          isLoading={isLoading}
          t={t}
          rangePreset={strengthRangePreset}
          onRangePresetChange={setStrengthRangePreset}
          deloadPeriods={deloadPeriods}
        />
      </motion.div>

      {/* Muscle & Exercise */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ExerciseBreakdownChart workouts={chartWorkouts} isLoading={isLoading} />
        <TopExercisesChart workouts={chartWorkouts} isLoading={isLoading} />
      </motion.div>

      {/* Load & Quality */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <WorkloadTrendChart workload={trends?.workload ?? []} isLoading={isLoading} t={t} />
        <ModalitySplitChart workouts={chartWorkouts} isLoading={isLoading} />
      </motion.div>

      <motion.div variants={itemVariants}>
        <BodyMetricsChart
          metrics={bodyMetrics}
          isLoading={isLoading}
          isError={bodyMetricsError}
          t={t}
        />
      </motion.div>
    </motion.div>
  );
}
