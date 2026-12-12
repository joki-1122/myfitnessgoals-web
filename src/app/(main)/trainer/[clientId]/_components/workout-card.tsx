'use client';

import { Workout } from '@/models/routine';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslations } from 'next-intl';
import { Clock, Dumbbell, Calendar } from 'lucide-react';

interface WorkoutCardProps {
  workout: Workout;
  locale: string;
  onClick: () => void;
}

export function WorkoutCard({ workout, locale, onClick }: WorkoutCardProps) {
  const t = useTranslations('ClientDetail');

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      return date.toLocaleDateString(locale === 'hr' ? 'hr-HR' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  const formatDuration = (startTime: string, endTime: string) => {
    if (!startTime || !endTime) return '-';
    try {
      const start = new Date(startTime);
      const end = new Date(endTime);
      const durationMs = end.getTime() - start.getTime();
      const minutes = Math.floor(durationMs / 60000);
      // Logged without a duration (e.g. from the calendar): nothing to show.
      if (minutes <= 0) return '—';

      if (minutes < 60) {
        return `${minutes} ${t('minutes')}`;
      }

      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      return `${hours}h ${remainingMinutes}${t('minutes')}`;
    } catch {
      return '-';
    }
  };

  const exerciseCount = workout.exercises?.length || 0;

  return (
    <Card
      className="cursor-pointer rounded-xl border-border/60 transition-colors hover:bg-secondary/40 hover:border-border"
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="font-light text-base">{workout.title}</h3>
            {workout.description && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                {workout.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4" />
            <span>{formatDate(workout.start_time)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            <span>{formatDuration(workout.start_time, workout.end_time)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Dumbbell className="h-4 w-4" />
            <span>
              {exerciseCount} {t('workout_exercises').toLowerCase()}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
