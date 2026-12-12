'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { motion } from 'framer-motion';
import { Dumbbell, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { deleteWorkout, getClientWorkouts } from '@/lib/services';
import { Workout } from '@/models/routine';
import { containerVariants, itemVariants } from '@/lib/animations';
import { WorkoutDetailCard } from '@/components/routine/RoutineDetailCard';
import { DateRangeFilter } from '@/components/date-range-filter';
import { cn } from '@/lib/utils';
import { ConfirmDialog } from '@/components/app-confirm-dialog';
import { toast } from 'sonner';

export default function ClientWorkoutsPage() {
  const t = useTranslations('ClientWorkouts');
  const tShared = useTranslations();
  const locale = useLocale();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const pageSize = 10;

  const [dateFrom, setDateFrom] = useState<string | undefined>();
  const [dateTo, setDateTo] = useState<string | undefined>();
  const hasDateFilter = dateFrom != null;
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    workoutId: string | null;
  }>({
    open: false,
    workoutId: null,
  });

  const fetchWorkouts = useCallback(async () => {
    setIsLoading(true);
    try {
      const userId = localStorage.getItem('user_id') || '';
      if (!userId) {
        setIsLoading(false);
        return;
      }
      const res = await getClientWorkouts(userId, locale, page, pageSize, dateFrom, dateTo);
      setWorkouts(res.data.items || res.data.results || []);
      setTotalCount(res.data.total_items || res.data.count || 0);
    } catch (error) {
      console.error('Failed to fetch workouts:', error);
    } finally {
      setIsLoading(false);
    }
  }, [locale, page, dateFrom, dateTo]);

  useEffect(() => {
    fetchWorkouts();
  }, [fetchWorkouts]);

  const totalPages = Math.ceil(totalCount / pageSize);

  const handleDateApply = (from?: string, to?: string) => {
    setPage(1);
    setDateFrom(from);
    setDateTo(to);
  };

  const handleDeleteWorkout = async () => {
    if (!confirmDialog.workoutId) return;

    const workoutId = confirmDialog.workoutId;

    try {
      await deleteWorkout(workoutId, locale);
      setWorkouts((prev) => {
        const next = prev.filter((workout) => workout.id !== workoutId);
        if (next.length === 0 && page > 1) {
          setPage((p) => Math.max(1, p - 1));
        }
        return next;
      });
      setTotalCount((prev) => Math.max(0, prev - 1));

      toast.success(t('workout_deleted_successfully'));
    } catch (error) {
      console.error('Failed to delete workout:', error);
      toast.error(t('failed_to_delete_workout'));
    }
  };

  return (
    <div className="min-h-full bg-background">
      <div className="fixed inset-0 overflow-hidden pointer-events-none"></div>

      <motion.div
        className="relative z-10 container mx-auto py-12 px-4 lg:px-6"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header */}
        <motion.div variants={itemVariants} className="mb-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center">
                  <Dumbbell className="w-4 h-4 text-muted-foreground" />
                </div>
                <h1 className="text-[26px] sm:text-[28px] font-light tracking-tight text-foreground">
                  {t('title')}
                </h1>
              </div>
              <p className="text-muted-foreground text-sm">{t('description')}</p>
            </div>
            <DateRangeFilter
              locale={locale}
              label={t('filter_date_range')}
              clearLabel={t('filter_clear')}
              applyLabel={t('filter_apply')}
              onApply={handleDateApply}
            />
          </div>
        </motion.div>

        {/* Workouts */}
        <motion.div variants={itemVariants}>
          {isLoading && workouts.length === 0 ? (
            <div className="p-12 text-center">
              <Loader2 className="w-8 h-8 text-muted-foreground animate-spin mx-auto" />
              <p className="text-sm text-muted-foreground mt-3">{t('loading')}</p>
            </div>
          ) : workouts.length > 0 ? (
            <div className="space-y-4">
              <div className={cn('space-y-3 transition-opacity', isLoading && 'opacity-50')}>
                {workouts.map((workout) => (
                  <WorkoutDetailCard
                    key={workout.id}
                    workout={workout}
                    deleteLabel={t('delete_workout')}
                    onDelete={() => setConfirmDialog({ open: true, workoutId: workout.id })}
                  />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-border/60">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    disabled={page <= 1 || isLoading}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    {t('previous')}
                  </Button>
                  <p className="text-sm text-muted-foreground tabular-nums">
                    {t('showing')} {(page - 1) * pageSize + 1}-
                    {Math.min(page * pageSize, totalCount)} {t('of')} {totalCount}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    disabled={page >= totalPages || isLoading}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    {t('next')}
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-card border border-border/60 p-12 text-center">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
                <Dumbbell className="w-5 h-5 text-muted-foreground" />
              </div>
              <p className="text-[15px] font-medium text-foreground mb-1">
                {hasDateFilter ? t('no_workouts_filtered') : t('no_workouts')}
              </p>
              <p className="text-sm text-muted-foreground">
                {hasDateFilter
                  ? t('no_workouts_filtered_description')
                  : t('no_workouts_description')}
              </p>
            </div>
          )}
        </motion.div>
      </motion.div>

      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChangeAction={(open) =>
          setConfirmDialog({ open, workoutId: open ? confirmDialog.workoutId : null })
        }
        onConfirmAction={handleDeleteWorkout}
        title={t('confirm_delete_title')}
        description={t('confirm_delete_description')}
        confirmText={tShared('Confirm')}
        cancelText={tShared('Cancel')}
        variant="destructive"
      />
    </div>
  );
}
