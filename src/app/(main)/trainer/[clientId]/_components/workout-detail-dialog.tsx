'use client';

import { Workout, Exercise } from '@/models/routine';
import { useTranslations } from 'next-intl';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { WorkoutSetsTable } from './workout-sets-table';
import { Clock, Calendar, Dumbbell, Timer, Hash } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface WorkoutDetailDialogProps {
  workout: Workout | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: string;
}

export function WorkoutDetailDialog({
  workout,
  open,
  onOpenChange,
  locale,
}: WorkoutDetailDialogProps) {
  const t = useTranslations('ClientDetail');

  if (!workout) return null;

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      return date.toLocaleDateString(locale === 'hr' ? 'hr-HR' : 'en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  const formatTime = (dateString: string) => {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '';
      return date.toLocaleTimeString(locale === 'hr' ? 'hr-HR' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  const formatDuration = (startTime: string, endTime: string) => {
    if (!startTime || !endTime) return '-';
    try {
      const start = new Date(startTime);
      const end = new Date(endTime);
      const durationMs = end.getTime() - start.getTime();
      const totalMinutes = Math.floor(durationMs / 60000);
      // Logged without a duration (e.g. from the calendar): nothing to show.
      if (totalMinutes <= 0) return '—';

      if (totalMinutes < 60) {
        return `${totalMinutes} ${t('minutes')}`;
      }

      const hours = Math.floor(totalMinutes / 60);
      const remainingMinutes = totalMinutes % 60;
      if (remainingMinutes === 0) {
        return `${hours}h`;
      }
      return `${hours}h ${remainingMinutes} ${t('minutes')}`;
    } catch {
      return '-';
    }
  };

  const formatRestTime = (seconds: number | null | undefined) => {
    if (!seconds) return null;
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  };

  // Calculate summary statistics
  const exerciseCount = workout.exercises?.length || 0;
  const totalSets = workout.exercises?.reduce((sum, ex) => sum + (ex.sets?.length || 0), 0) || 0;
  const totalVolume =
    workout.exercises?.reduce((sum, ex) => {
      return (
        sum +
        (ex.sets?.reduce((setSum, set) => {
          const load = set.load_in_grams || 0;
          const reps = set.reps || 0;
          return setSum + load * reps;
        }, 0) || 0)
      );
    }, 0) || 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="text-[18px] font-medium tracking-tight">
            {workout.title}
          </DialogTitle>
          {workout.description && (
            <p className="text-sm text-muted-foreground mt-1">{workout.description}</p>
          )}
        </DialogHeader>

        {/* Summary Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="bg-card border border-border">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Calendar className="h-4 w-4" />
                <span className="text-xs font-normal">{t('workout_date')}</span>
              </div>
              <p className="text-sm font-normal tabular-nums">{formatDate(workout.start_time)}</p>
            </CardContent>
          </Card>

          <Card className="bg-card border border-border">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Clock className="h-4 w-4" />
                <span className="text-xs font-normal">{t('time_range')}</span>
              </div>
              <p className="text-sm font-normal tabular-nums">
                {workout.start_time === workout.end_time
                  ? formatTime(workout.end_time)
                  : `${formatTime(workout.start_time)} - ${formatTime(workout.end_time)}`}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card border border-border">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Timer className="h-4 w-4" />
                <span className="text-xs font-normal">{t('workout_duration')}</span>
              </div>
              <p className="text-sm font-normal tabular-nums">
                {formatDuration(workout.start_time, workout.end_time)}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card border border-border">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Hash className="h-4 w-4" />
                <span className="text-xs font-normal">{t('total_sets')}</span>
              </div>
              <p className="text-sm font-normal tabular-nums">
                {totalSets} {t('sets_label')}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Volume summary if applicable */}
        {totalVolume > 0 && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Dumbbell className="h-4 w-4" />
            <span>
              {t('total_volume')}:{' '}
              <strong className="tabular-nums">{(totalVolume / 1000).toFixed(0)} kg</strong> (
              <span className="tabular-nums">{exerciseCount}</span>{' '}
              {t('workout_exercises').toLowerCase()})
            </span>
          </div>
        )}

        {/* Exercises List */}
        <ScrollArea className="max-h-[50vh] pr-4">
          <div className="space-y-4">
            {workout.exercises
              ?.sort((a, b) => a.index - b.index)
              .map((exercise, idx) => (
                <Card key={exercise.id} className="overflow-hidden">
                  <div className="bg-card border border-border px-4 py-3 border-b">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Badge
                          variant="outline"
                          className="h-6 w-6 rounded-full p-0 flex items-center justify-center text-xs"
                        >
                          {idx + 1}
                        </Badge>
                        <div>
                          <h4 className="font-light">{exercise.title}</h4>
                          {exercise.notes && (
                            <p className="text-sm text-muted-foreground mt-0.5">{exercise.notes}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {exercise.rest_seconds && (
                          <span className="flex items-center gap-1">
                            <Timer className="h-3 w-3" />
                            {t('rest')}: {formatRestTime(exercise.rest_seconds)}
                          </span>
                        )}
                        <span className="tabular-nums">
                          {exercise.sets?.length || 0} {t('sets_label')}
                        </span>
                      </div>
                    </div>
                  </div>
                  <CardContent className="p-0">
                    <WorkoutSetsTable sets={exercise.sets || []} />
                  </CardContent>
                </Card>
              ))}

            {(!workout.exercises || workout.exercises.length === 0) && (
              <p className="text-center text-muted-foreground py-8">
                {t('no_exercises_in_workout')}
              </p>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
