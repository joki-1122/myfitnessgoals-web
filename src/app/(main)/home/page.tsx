'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { motion } from 'framer-motion';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { getDashboard, getMyReadiness } from '@/lib/services';
import { DashboardResponse, PerformancePeriod } from '@/models/dashboard';
import { ReadinessEntry } from '@/models/analytics';
import { containerVariants, itemVariants } from '@/lib/animations';

import { TodayStats } from './_components/TodayStats';
import { AlertsBanner } from './_components/AlertsBanner';
import { KpiStrip } from './_components/KpiStrip';
import { ClientActivityChart } from './_components/ClientActivityChart';
import { ClientOverview } from './_components/ClientOverview';
import { ReadinessAlerts } from './_components/ReadinessAlerts';
import { ClientRoster } from './_components/ClientRoster';
import { RecentActivityCollapsed } from './_components/RecentActivityCollapsed';
import { WeeklyActivityChart } from './_components/WeeklyActivityChart';
import { ReadinessRing } from '@/components/charts/ReadinessRing';

interface UserData {
  firstName: string;
  lastName: string;
}

function getRelativeTime(
  dateString: string,
  t: (key: string, values?: Record<string, number>) => string,
): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return t('time_now');
  if (diffMins < 60) return t('time_minutes_ago', { count: diffMins });
  if (diffHours < 24) return t('time_hours_ago', { count: diffHours });
  if (diffDays < 7) return t('time_days_ago', { count: diffDays });
  return t('time_weeks_ago', { count: Math.floor(diffDays / 7) });
}

export default function Home() {
  const t = useTranslations('Dashboard');
  const locale = useLocale();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [performancePeriod, setPerformancePeriod] = useState<PerformancePeriod>('month');
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const liveRegionRef = useRef<HTMLDivElement>(null);

  const [latestReadiness, setLatestReadiness] = useState<ReadinessEntry | null>(null);
  const [readinessLoading, setReadinessLoading] = useState(true);

  useEffect(() => {
    const firstName = localStorage.getItem('first_name') || '';
    const lastName = localStorage.getItem('last_name') || '';
    if (firstName || lastName) {
      setUserData({ firstName, lastName });
    }
  }, []);

  const fetchDashboard = useCallback(
    async (period: PerformancePeriod) => {
      setIsLoading(true);
      setHasError(false);
      try {
        const res = await getDashboard(locale, period);
        const data = res.data as DashboardResponse;
        setDashboard(data);
        if (data.trainer) {
          setUserData({
            firstName: data.trainer.first_name,
            lastName: data.trainer.last_name,
          });
        }
      } catch (error) {
        console.error('Failed to fetch dashboard:', error);
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    },
    [locale],
  );

  useEffect(() => {
    fetchDashboard(performancePeriod);
  }, [fetchDashboard, performancePeriod]);

  useEffect(() => {
    const fetchReadiness = async () => {
      setReadinessLoading(true);
      try {
        const res = await getMyReadiness(locale, undefined, undefined, 1).catch(() => null);
        if (res) {
          const data = res.data;
          setLatestReadiness(data.length > 0 ? data[0] : null);
        }
      } catch {
        // readiness is non-critical
      } finally {
        setReadinessLoading(false);
      }
    };
    fetchReadiness();
  }, [locale]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('good_morning');
    if (hour < 18) return t('good_afternoon');
    return t('good_evening');
  };

  const dedupe = <T extends { id: string }>(items: T[]): T[] => {
    const seen = new Set<string>();
    return items.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  };

  const recentActivity = dedupe(dashboard?.recent_activity ?? []);
  const upcomingAlerts = dedupe(dashboard?.upcoming?.items ?? []);
  const relativeTime = (dateString: string) => getRelativeTime(dateString, t);

  if (hasError) {
    return (
      <div className="flex items-center justify-center h-full min-h-[60vh]">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-14 h-14 rounded-full bg-warning/10 flex items-center justify-center">
            <AlertTriangle className="w-7 h-7 text-warning" />
          </div>
          <p className="text-base font-normal text-foreground">{t('error_loading_dashboard')}</p>
          <button
            onClick={() => fetchDashboard(performancePeriod)}
            className="px-4 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover active:bg-on-primary-container transition-colors"
          >
            {t('try_again')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      className="container mx-auto pt-2 pb-6 px-4 lg:px-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Screen reader */}
      <div ref={liveRegionRef} aria-live="polite" aria-atomic="true" className="sr-only">
        {!isLoading &&
          dashboard &&
          `Dashboard loaded. ${dashboard.stats.total_clients} clients, ${dashboard.stats.active_routines} routines.`}
      </div>

      {/* Header */}
      <motion.div variants={itemVariants} className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[15px] text-muted-foreground mb-1">{getGreeting()}</p>
            <h1
              className="text-[26px] sm:text-[28px] font-light tracking-tight text-foreground"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {userData ? `${userData.firstName} ${userData.lastName}` : t('loading')}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <ReadinessRing entry={latestReadiness} isLoading={readinessLoading} t={t} />
          </div>
        </div>
      </motion.div>

      {/* Today's Snapshot */}
      <motion.div variants={itemVariants}>
        <TodayStats
          workoutsToday={dashboard?.today?.workouts_today ?? 0}
          clientsActiveToday={dashboard?.today?.clients_active_today ?? 0}
          isLoading={isLoading}
          t={t}
        />
      </motion.div>

      {/* Alerts */}
      <motion.div variants={itemVariants}>
        <AlertsBanner alerts={upcomingAlerts} t={t} />
      </motion.div>

      {/* KPI Cards + Insights */}
      <motion.div variants={itemVariants}>
        <KpiStrip
          dashboard={dashboard}
          isLoading={isLoading}
          period={performancePeriod}
          onPeriodChange={setPerformancePeriod}
          t={t}
        />
      </motion.div>

      {/* Workout Activity Chart (pre-aggregated from API) */}
      <motion.div variants={itemVariants} className="mb-6">
        <WeeklyActivityChart
          activity={dashboard?.workout_activity ?? null}
          isLoading={isLoading}
          t={t}
          locale={locale}
        />
      </motion.div>

      {/* Charts: Activity + Performance Gauges */}
      <motion.div
        variants={itemVariants}
        className="grid lg:grid-cols-2 gap-6 mb-6 items-stretch [&>div]:min-h-[320px] [&>div>div]:h-full"
      >
        <div>
          <ClientActivityChart clients={dashboard?.clients ?? []} isLoading={isLoading} t={t} />
        </div>
        <div>
          <ClientOverview clients={dashboard?.clients ?? []} isLoading={isLoading} t={t} />
        </div>
      </motion.div>

      {/* Readiness Alerts (only shown if data exists) */}
      {(dashboard?.readiness_alerts?.length ?? 0) > 0 && (
        <motion.div variants={itemVariants} initial={false} className="mb-6">
          <ReadinessAlerts alerts={dashboard?.readiness_alerts ?? []} t={t} />
        </motion.div>
      )}

      {/* Client Roster + Recent Activity */}
      <motion.div variants={itemVariants} className="grid lg:grid-cols-2 gap-6">
        <ClientRoster clients={dashboard?.clients ?? []} isLoading={isLoading} t={t} />
        <RecentActivityCollapsed activities={recentActivity} t={t} getRelativeTime={relativeTime} />
      </motion.div>
    </motion.div>
  );
}
