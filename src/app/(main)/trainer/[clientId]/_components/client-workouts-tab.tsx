'use client';

import { useEffect, useState, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { deleteWorkout, getClientWorkouts } from '@/lib/services';
import { Workout } from '@/models/routine';
import { Loader2, Dumbbell } from 'lucide-react';
import { toast } from 'sonner';
import { getToastErrorMessage } from '@/lib/errorHandler';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { WorkoutDetailCard } from '@/components/routine/RoutineDetailCard';
import { DateRangeFilter } from '@/components/date-range-filter';
import { cn } from '@/lib/utils';
import { ConfirmDialog } from '@/components/app-confirm-dialog';

interface ClientWorkoutsTabProps {
  clientId: string;
  locale: string;
}

export function ClientWorkoutsTab({ clientId, locale }: ClientWorkoutsTabProps) {
  const t = useTranslations('ClientDetail');
  const tShared = useTranslations();

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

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

  const fetchWorkouts = useCallback(
    async (pageNum: number, from?: string, to?: string) => {
      setIsLoading(true);
      try {
        const response = await getClientWorkouts(clientId, locale, pageNum, pageSize, from, to);
        setWorkouts(response.data.items || []);
        setTotalPages(response.data.total_pages || 1);
        setTotalItems(response.data.total_items || 0);
      } catch (error) {
        toast.error(getToastErrorMessage(error));
        setWorkouts([]);
      } finally {
        setIsLoading(false);
      }
    },
    [clientId, locale, pageSize],
  );

  useEffect(() => {
    fetchWorkouts(page, dateFrom, dateTo);
  }, [fetchWorkouts, page, dateFrom, dateTo]);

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
      const nextTotalItems = Math.max(0, totalItems - 1);

      setWorkouts((prev) => {
        const next = prev.filter((workout) => workout.id !== workoutId);
        if (next.length === 0 && page > 1) {
          setPage((p) => Math.max(1, p - 1));
        }
        return next;
      });
      setTotalItems(nextTotalItems);
      setTotalPages(Math.max(1, Math.ceil(nextTotalItems / pageSize)));

      toast.success(t('workout_deleted_successfully'));
    } catch (error) {
      console.error('Failed to delete workout:', error);
      toast.error(t('failed_to_delete_workout'));
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="text-[15px] font-medium">{t('tab_workouts')}</CardTitle>
              <CardDescription>{t('workouts_description')}</CardDescription>
            </div>
            <DateRangeFilter
              locale={locale}
              label={t('filter_date_range')}
              clearLabel={t('filter_clear')}
              applyLabel={t('filter_apply')}
              onApply={handleDateApply}
            />
          </div>
        </CardHeader>
        <CardContent>
          {/* Loading state */}
          {isLoading && workouts.length === 0 && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">{t('loading_workouts')}</span>
            </div>
          )}

          {/* Empty state */}
          {!isLoading && workouts.length === 0 && (
            <div className="flex flex-col items-center text-center py-12">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                <Dumbbell className="h-4 w-4 text-muted-foreground" />
              </div>
              <h3 className="mt-3 text-sm font-medium text-foreground">
                {hasDateFilter ? t('no_workouts_filtered') : t('no_workouts')}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                {hasDateFilter
                  ? t('no_workouts_filtered_description')
                  : t('no_workouts_description')}
              </p>
            </div>
          )}

          {/* Workouts list */}
          {workouts.length > 0 && (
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
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    disabled={page === 1 || isLoading}
                  >
                    {tShared('Previous')}
                  </Button>
                  <div className="text-sm text-muted-foreground tabular-nums">
                    {t('showing')} {(page - 1) * pageSize + 1}-
                    {Math.min(page * pageSize, totalItems)} {t('of')} {totalItems}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                    disabled={page === totalPages || isLoading}
                  >
                    {tShared('Next')}
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChangeAction={(open) =>
          setConfirmDialog({ open, workoutId: open ? confirmDialog.workoutId : null })
        }
        onConfirmAction={handleDeleteWorkout}
        title={t('confirm_delete_workout_title')}
        description={t('confirm_delete_workout_description')}
        confirmText={tShared('Confirm')}
        cancelText={tShared('Cancel')}
        variant="destructive"
      />
    </>
  );
}
