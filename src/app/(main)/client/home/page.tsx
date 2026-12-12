'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { motion } from 'framer-motion';
import { Activity, ListOrdered, FileText, ChevronRight, Dumbbell, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import {
  getRoutines,
  getClientWorkouts,
  getContractsPaginated,
  getMyTrends,
  getMyReadiness,
  getMyBodyMetrics,
} from '@/lib/services';
import { containerVariants, itemVariants } from '@/lib/animations';
import { Routine, Workout } from '@/models/routine';
import { TrendsResponse, ReadinessEntry, BodyMetricEntry } from '@/models/analytics';
import { Skeleton } from '@/components/ui/skeleton';
import WorkoutFrequencyChart from '@/components/charts/WorkoutFrequencyChart';
import VolumeProgressionChart from '@/components/charts/VolumeProgressionChart';
import ExerciseBreakdownChart from '@/components/charts/ExerciseBreakdownChart';
import TrainingConsistencyChart from '@/components/charts/TrainingConsistencyChart';
import TopExercisesChart from '@/components/charts/TopExercisesChart';
import StrengthProgressChart, {
  StrengthRangePreset,
} from '@/components/charts/StrengthProgressChart';
import { ReadinessRing } from '@/components/charts/ReadinessRing';
import { SignalCards } from '@/components/charts/SignalCards';
import { aggregateStrengthProgressSeries } from '@/lib/chart-data';
import { filterWorkoutsByRange } from '@/lib/chart-range';
import BodyMetricsChart from '@/components/charts/BodyMetricsChart';
import { TodayCard } from './_components/TodayCard';

interface UserData {
  firstName: string;
  lastName: string;
}

const MIN_TS = new Date('2020-01-01').getTime();

export default function ClientHome() {
  const t = useTranslations('ClientDashboard');
  const tDetail = useTranslations('ClientDetail');
  const locale = useLocale();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [routinesTotal, setRoutinesTotal] = useState(0);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [workoutsTotal, setWorkoutsTotal] = useState(0);
  const [activeContracts, setActiveContracts] = useState(0);
  const [chartWorkouts, setChartWorkouts] = useState<Workout[]>([]);
  const [trends, setTrends] = useState<TrendsResponse | null>(null);
  const [latestReadiness, setLatestReadiness] = useState<ReadinessEntry | null>(null);
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetricEntry[]>([]);
  const [strengthRangePreset, setStrengthRangePreset] = useState<StrengthRangePreset>('90d');

  useEffect(() => {
    const firstName = localStorage.getItem('first_name') || '';
    const lastName = localStorage.getItem('last_name') || '';
    if (firstName || lastName) {
      setUserData({ firstName, lastName });
    }
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const userId = localStorage.getItem('user_id') || '';
      const now = new Date();
      const thirtyDaysAgo = new Date(now);
      thirtyDaysAgo.setDate(now.getDate() - 30);
      const yearAgo = new Date(now);
      yearAgo.setDate(now.getDate() - 365);
      const fromStr = thirtyDaysAgo.toISOString().split('T')[0];
      const yearFromStr = yearAgo.toISOString().split('T')[0];
      const toStr = now.toISOString().split('T')[0];
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

      async function fetchAllWorkouts(): Promise<Workout[]> {
        if (!userId) return [];
        const PAGE = 200;
        const all: Workout[] = [];
        let page = 1;
        while (true) {
          const res = await getClientWorkouts(userId, locale, page, PAGE, yearFromStr, toStr).catch(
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

      const [routinesRes, allWorkouts, contractsRes, trendsRes, readinessRes, metricsRes] =
        await Promise.all([
          getRoutines(locale, 1, 5, undefined, true),
          fetchAllWorkouts(),
          getContractsPaginated(locale, 1, 1, undefined, 'active'),
          getMyTrends(locale, fromStr, toStr, 'week', timezone).catch(() => null),
          getMyReadiness(locale, undefined, undefined, 1).catch(() => null),
          getMyBodyMetrics(locale, yearFromStr, toStr).catch(() => null),
        ]);
      setRoutines(routinesRes.data.items || []);
      setRoutinesTotal(routinesRes.data.total_items || 0);
      setWorkouts(allWorkouts.slice(0, 5));
      setWorkoutsTotal(allWorkouts.length);
      setActiveContracts(contractsRes.data.total_items || contractsRes.data.count || 0);
      setChartWorkouts(allWorkouts);

      if (trendsRes) setTrends(trendsRes.data);
      if (readinessRes) {
        const data = readinessRes.data;
        setLatestReadiness(data.length > 0 ? data[0] : null);
      }
      setBodyMetrics(Array.isArray(metricsRes?.data) ? metricsRes.data : []);
    } catch (error) {
      console.error('Failed to fetch client dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const avgWorkoutsPerWeek = useMemo(() => {
    if (isLoading || !chartWorkouts.length) return '--';
    const since30d = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const count = chartWorkouts.filter((w) => {
      const raw = w.start_time || w.end_time || w.created_at;
      if (!raw) return false;
      const ts = new Date(raw).getTime();
      return ts >= MIN_TS && ts >= since30d;
    }).length;
    return count > 0 ? (count / 4).toFixed(1) : '--';
  }, [isLoading, chartWorkouts]);

  const strengthWorkouts = useMemo(
    () => filterWorkoutsByRange(chartWorkouts, strengthRangePreset),
    [chartWorkouts, strengthRangePreset],
  );
  const strengthProgress = useMemo(
    () => aggregateStrengthProgressSeries(strengthWorkouts),
    [strengthWorkouts],
  );

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('good_morning');
    if (hour < 18) return t('good_afternoon');
    return t('good_evening');
  };

  const stats = [
    {
      title: t('total_workouts'),
      value: workoutsTotal,
      icon: Activity,
      href: '/client/workouts',
      iconBg: 'bg-secondary',
      iconColor: 'text-muted-foreground',
    },
    {
      title: t('avg_workouts_per_week_stat'),
      value: avgWorkoutsPerWeek,
      icon: TrendingUp,
      href: '/client/workouts',
      iconBg: 'bg-secondary',
      iconColor: 'text-muted-foreground',
    },
    {
      title: t('assigned_routines'),
      value: routinesTotal,
      icon: ListOrdered,
      href: '/client/routines',
      iconBg: 'bg-secondary',
      iconColor: 'text-muted-foreground',
    },
    {
      title: t('active_contracts'),
      value: activeContracts,
      icon: FileText,
      href: '/contract',
      iconBg: 'bg-secondary',
      iconColor: 'text-muted-foreground',
    },
  ];

  return (
    <motion.div
      className="container mx-auto pt-2 pb-12 px-4 lg:px-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header + Readiness */}
      <motion.div variants={itemVariants} className="mb-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground mb-1">{getGreeting()}</p>
            <h1
              className="text-[26px] sm:text-[28px] font-light tracking-tight text-foreground"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {userData ? `${userData.firstName} ${userData.lastName}` : t('loading')}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <ReadinessRing entry={latestReadiness} isLoading={isLoading} t={t} />
          </div>
        </div>
      </motion.div>

      {/* Today: the session, the next one, or the start-date prompt */}
      <motion.div variants={itemVariants} className="mb-4">
        <TodayCard hasCoach={!isLoading && activeContracts > 0} />
      </motion.div>

      {/* Signals */}
      {trends?.signals && trends.signals.length > 0 && (
        <motion.div variants={itemVariants} initial={false} className="mb-3">
          <SignalCards signals={trends.signals} isLoading={isLoading} t={t} />
        </motion.div>
      )}

      {/* Stat Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.title} href={stat.href}>
              <div className="group rounded-xl bg-card border border-border/60 p-5 cursor-pointer hover:bg-secondary/40 hover:border-border focus-within:ring-2 focus-within:ring-primary/50 transition-colors duration-200">
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className={`w-8 h-8 rounded-lg ${stat.iconBg} flex items-center justify-center`}
                  >
                    <Icon className={`w-4 h-4 ${stat.iconColor}`} />
                  </div>
                  <span className="text-sm font-light text-foreground">{stat.title}</span>
                </div>
                <span className="text-[26px] font-light text-foreground tabular-nums ml-[9px] block">
                  {isLoading ? <Skeleton className="h-7 w-10 inline-block" /> : stat.value}
                </span>
              </div>
            </Link>
          );
        })}
      </motion.div>

      {/* Assigned Routines + Recent Workouts */}
      <motion.div variants={itemVariants} className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Assigned Routines */}
        <div className="rounded-xl bg-card border border-border/60 overflow-hidden">
          <div className="px-6 pt-5 pb-3 flex items-center justify-between">
            <h3 className="text-[15px] font-medium text-foreground">
              {t('assigned_routines_title')}
            </h3>
            <Link
              href="/client/routines"
              className="text-[13px] text-muted-foreground hover:text-foreground font-medium transition-colors"
            >
              {t('view_all')}
            </Link>
          </div>
          {isLoading ? (
            <div className="px-4 pb-4 space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : routines.length > 0 ? (
            <div className="divide-y divide-border/40 max-h-[240px] overflow-y-auto">
              {routines.map((routine) => (
                <Link key={routine.id} href={`/client/routines/${routine.id}`}>
                  <div className="group flex items-center gap-3 px-6 py-3 hover:bg-secondary/40 transition-colors cursor-pointer">
                    <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                      <Dumbbell className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-light text-foreground truncate">{routine.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {t('exercisesCount', { count: routine.exercises?.length ?? 0 })}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center mb-3">
                <ListOrdered className="w-5 h-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-light text-foreground">{t('no_routines')}</p>
              <p className="text-xs text-muted-foreground">{t('no_routines_description')}</p>
            </div>
          )}
        </div>

        {/* Recent Workouts */}
        <div className="rounded-xl bg-card border border-border/60 overflow-hidden">
          <div className="px-6 pt-5 pb-3 flex items-center justify-between">
            <h3 className="text-[15px] font-medium text-foreground">
              {t('recent_workouts_title')}
            </h3>
            <Link
              href="/client/workouts"
              className="text-[13px] text-muted-foreground hover:text-foreground font-medium transition-colors"
            >
              {t('view_all')}
            </Link>
          </div>
          {isLoading ? (
            <div className="px-4 pb-4 space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : workouts.length > 0 ? (
            <div className="divide-y divide-border/40 max-h-[240px] overflow-y-auto">
              {workouts.map((workout) => {
                const startMs = new Date(workout.start_time || workout.created_at).getTime();
                const endMs = workout.end_time ? new Date(workout.end_time).getTime() : NaN;
                const durationMin =
                  Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs
                    ? Math.round((endMs - startMs) / 60000)
                    : null;
                return (
                  <div key={workout.id} className="flex items-center gap-3 px-6 py-3">
                    <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                      <Activity className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-light text-foreground truncate">
                        {workout.title || t('workout')}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(workout.start_time || workout.created_at).toLocaleDateString(
                          locale,
                          { month: 'short', day: 'numeric' },
                        )}
                        {durationMin != null && ` · ${durationMin} ${t('minutes_short')}`}
                        {' · '}
                        {t('exercisesCount', { count: workout.exercises?.length ?? 0 })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center mb-3">
                <Activity className="w-5 h-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-light text-foreground">{t('no_workouts')}</p>
              <p className="text-xs text-muted-foreground">{t('no_workouts_description')}</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Frequency & Consistency */}
      <motion.div variants={itemVariants} className="grid md:grid-cols-2 gap-6 mb-6">
        <WorkoutFrequencyChart workouts={chartWorkouts} isLoading={isLoading} />
        <TrainingConsistencyChart workouts={chartWorkouts} isLoading={isLoading} />
      </motion.div>

      {/* Volume & Strength */}
      <motion.div variants={itemVariants} className="grid md:grid-cols-2 gap-6 mb-6">
        <VolumeProgressionChart workouts={chartWorkouts} isLoading={isLoading} />
        <StrengthProgressChart
          strengthProgress={strengthProgress}
          isLoading={isLoading}
          t={tDetail}
          rangePreset={strengthRangePreset}
          onRangePresetChange={setStrengthRangePreset}
        />
      </motion.div>

      {/* Muscle & Exercise */}
      <motion.div variants={itemVariants} className="grid md:grid-cols-2 gap-6 mb-6">
        <ExerciseBreakdownChart workouts={chartWorkouts} isLoading={isLoading} />
        <TopExercisesChart workouts={chartWorkouts} isLoading={isLoading} />
      </motion.div>

      {/* Body Metrics */}
      <motion.div variants={itemVariants}>
        <BodyMetricsChart metrics={bodyMetrics} isLoading={isLoading} t={tDetail} />
      </motion.div>
    </motion.div>
  );
}
