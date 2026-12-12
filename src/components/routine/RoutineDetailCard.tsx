'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  Pencil,
  Trash2,
  Dumbbell,
  Timer,
  Calendar,
  Clock,
  Activity,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';
import { Routine, Workout, Exercise, Set as ExerciseSet } from '@/models/routine';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface RoutineDetailCardProps {
  routine: Routine;
  onEdit?: () => void;
  editHref?: string;
  onDelete?: () => void;
  defaultExpanded?: boolean;
}

const SET_TYPE_KEYS: Record<string, string> = {
  'Warm up': 'set_type_warm_up',
  Normal: 'set_type_normal',
  Failure: 'set_type_failure',
  Drop: 'set_type_drop',
};

function SetTypeBadge({ type }: { type: string }) {
  const t = useTranslations('ClientDetail');
  const variant =
    type === 'Warm up'
      ? 'secondary'
      : type === 'Failure'
        ? 'destructive'
        : type === 'Drop'
          ? 'outline'
          : 'default';
  const label = SET_TYPE_KEYS[type] ? t(SET_TYPE_KEYS[type]) : type;
  return (
    <Badge variant={variant} className="text-[10px] px-1.5 py-0 h-4 leading-none">
      {label}
    </Badge>
  );
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function SetsTable({
  sets,
  columns,
  t,
}: {
  sets: ExerciseSet[];
  columns: SetColumns;
  t: (key: string) => string;
}) {
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="border-b border-border">
          <th className="py-1.5 pl-2 pr-3 text-left font-normal text-muted-foreground w-24">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 shrink-0 text-center">#</span>
              <span>{t('type')}</span>
            </span>
          </th>
          {columns.load && (
            <th className="py-1.5 px-2 text-center font-normal text-muted-foreground">
              {t('load')}
            </th>
          )}
          {columns.reps && (
            <th className="py-1.5 px-2 text-center font-normal text-muted-foreground">
              {t('reps')}
            </th>
          )}
          {columns.duration && (
            <th className="py-1.5 px-2 text-center font-normal text-muted-foreground">
              {t('duration')}
            </th>
          )}
          {columns.rpe && (
            <th className="py-1.5 px-2 text-center font-normal text-muted-foreground">RPE</th>
          )}
        </tr>
      </thead>
      <tbody>
        {sets.map((set, idx) => (
          <tr
            key={set.id}
            className={`border-b border-border/30 last:border-0 transition-colors hover:bg-accent/30 ${
              idx % 2 === 0 ? 'bg-transparent' : 'bg-muted/15'
            }`}
          >
            <td className="py-1.5 pl-2 pr-3 text-left w-24">
              <span className="inline-flex items-center gap-1.5">
                <span className="text-muted-foreground font-mono text-[10px] w-3 shrink-0">
                  {idx + 1}
                </span>
                <SetTypeBadge type={set.type} />
              </span>
            </td>
            {columns.load && (
              <td className="py-1.5 px-2 text-center font-normal tabular-nums">
                {set.load_in_grams != null && set.load_in_grams > 0 ? (
                  `${(set.load_in_grams / 1000).toFixed(1)} kg`
                ) : (
                  <span className="text-muted-foreground/50">—</span>
                )}
              </td>
            )}
            {columns.reps && (
              <td className="py-1.5 px-2 text-center font-normal tabular-nums">
                {set.reps != null && set.reps > 0 ? (
                  set.reps
                ) : (
                  <span className="text-muted-foreground/50">—</span>
                )}
              </td>
            )}
            {columns.duration && (
              <td className="py-1.5 px-2 text-center font-normal tabular-nums">
                {set.duration_in_seconds != null && set.duration_in_seconds > 0 ? (
                  formatDuration(set.duration_in_seconds)
                ) : (
                  <span className="text-muted-foreground/50">—</span>
                )}
              </td>
            )}
            {columns.rpe && (
              <td className="py-1.5 px-2 text-center font-normal tabular-nums">
                {set.rpe != null ? set.rpe : <span className="text-muted-foreground/50">—</span>}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface SetColumns {
  load: boolean;
  reps: boolean;
  duration: boolean;
  rpe: boolean;
}

function getSetColumns(sets: ExerciseSet[]): SetColumns {
  return {
    load: sets.some((s) => s.load_in_grams != null && s.load_in_grams > 0),
    reps: sets.some((s) => s.reps != null && s.reps > 0),
    duration: sets.some((s) => s.duration_in_seconds != null && s.duration_in_seconds > 0),
    rpe: sets.some((s) => s.rpe != null),
  };
}

function ExerciseSection({ exercise, index }: { exercise: Exercise; index: number }) {
  const t = useTranslations('ClientDetail');
  const [isOpen, setIsOpen] = useState(false);
  const sets = (exercise.sets ?? []).sort((a, b) => a.index - b.index);
  const columns = getSetColumns(sets);

  return (
    <div className="rounded-lg border border-border bg-card shadow-subtle overflow-hidden">
      {/* Exercise header */}
      <button
        type="button"
        className="w-full flex items-center gap-3 px-8 py-3 text-left hover:bg-accent/20 transition-colors"
        onClick={() => setIsOpen((p) => !p)}
      >
        <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10 text-primary text-xs font-medium shrink-0">
          {index + 1}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-normal truncate">
            {exercise.exerciseTemplate?.name ?? exercise.exercise_template?.name ?? exercise.title}
          </p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-[11px] text-muted-foreground">
              {sets.length} {sets.length === 1 ? 'set' : 'sets'}
            </span>
            {exercise.rest_seconds != null && exercise.rest_seconds > 0 && (
              <>
                <span className="text-muted-foreground/40 text-[11px]">&middot;</span>
                <span className="text-[11px] text-muted-foreground flex items-center gap-0.5">
                  <Timer className="h-3 w-3" />
                  {formatDuration(exercise.rest_seconds)}
                </span>
              </>
            )}
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
            isOpen ? '' : '-rotate-90'
          }`}
        />
      </button>

      {/* Sets — animated expand */}
      <AnimatePresence initial={false}>
        {isOpen && sets.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="border-t bg-muted/20 overflow-hidden">
              <SetsTable sets={sets} columns={columns} t={t} />
            </div>
            {/* Notes */}
            {exercise.notes && (
              <div className="border-t px-4 py-2">
                <p className="text-xs text-muted-foreground italic">{exercise.notes}</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function RoutineDetailCard({
  routine,
  editHref,
  onDelete,
  defaultExpanded = false,
}: RoutineDetailCardProps) {
  const t = useTranslations('ClientDetail');
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const exercises = (routine.exercises ?? []).sort((a, b) => a.index - b.index);

  return (
    <div className="rounded-lg border border-border bg-card shadow-subtle overflow-hidden transition-shadow hover:shadow-card">
      {/* Routine header */}
      <div
        className="flex items-center gap-3 p-4 cursor-pointer hover:bg-accent/20 transition-colors"
        onClick={() => setIsExpanded((p) => !p)}
      >
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <Dumbbell className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-light text-base">{routine.title}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t('exercisesCount', { count: exercises.length })}
          </p>
        </div>
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {editHref && (
            <Link href={editHref}>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                aria-label={t('edit_routine')}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </Link>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              aria-label={t('confirm_remove_routine_title')}
              onClick={onDelete}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
        <ChevronDown
          className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
            isExpanded ? '' : '-rotate-90'
          }`}
        />
      </div>

      {/* Exercises — animated expand */}
      <AnimatePresence initial={false}>
        {isExpanded && exercises.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="border-t bg-muted/10 px-12 py-3 space-y-2">
              {exercises.map((exercise, idx) => (
                <ExerciseSection key={exercise.id} exercise={exercise} index={idx} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- WorkoutDetailCard ---

interface WorkoutDetailCardProps {
  workout: Workout;
  defaultExpanded?: boolean;
  onDelete?: () => void;
  deleteLabel?: string;
}

function formatWorkoutDate(dateString: string, locale: string): string {
  try {
    return new Date(dateString).toLocaleDateString(locale === 'hr' ? 'hr-HR' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateString;
  }
}

function formatWorkoutDuration(startTime: string, endTime: string): string {
  try {
    const mins = Math.floor((new Date(endTime).getTime() - new Date(startTime).getTime()) / 60000);
    if (mins <= 0) return '—';
    if (mins < 60) return `${mins} min`;
    return `${Math.floor(mins / 60)} h ${mins % 60} min`;
  } catch {
    return '-';
  }
}

export function WorkoutDetailCard({
  workout,
  defaultExpanded = false,
  onDelete,
  deleteLabel,
}: WorkoutDetailCardProps) {
  const t = useTranslations('ClientDetail');
  const locale = useLocale();
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const exercises = (workout.exercises ?? []).sort((a, b) => a.index - b.index);

  return (
    <div className="rounded-lg border border-border bg-card shadow-subtle overflow-hidden transition-shadow hover:shadow-card">
      {/* Workout header */}
      <div
        className="flex items-center gap-3 p-4 cursor-pointer hover:bg-accent/20 transition-colors"
        onClick={() => setIsExpanded((p) => !p)}
      >
        <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center shrink-0">
          <Activity className="h-5 w-5 text-success" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-light text-base">{workout.title}</h3>
          <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatWorkoutDate(workout.start_time, locale)}
            </span>
            {workout.start_time && workout.end_time && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatWorkoutDuration(workout.start_time, workout.end_time)}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Dumbbell className="h-3 w-3" />
              {t('exercisesCount', { count: exercises.length })}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {onDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              aria-label={deleteLabel ?? t('delete_workout')}
              onClick={onDelete}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
          <ChevronDown
            className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
              isExpanded ? '' : '-rotate-90'
            }`}
          />
        </div>
      </div>

      {/* Exercises — animated expand */}
      <AnimatePresence initial={false}>
        {isExpanded && exercises.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="border-t bg-muted/10 px-12 py-3 space-y-2">
              {exercises.map((exercise, idx) => (
                <ExerciseSection key={exercise.id} exercise={exercise} index={idx} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
