'use client';

import { Exercise } from '@/models/routine';
import { ExerciseTemplate } from '@/models/exercise';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Dumbbell,
  GripVertical,
  Trash2,
  Plus,
  ChevronDown,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  History,
} from 'lucide-react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useTranslations, useLocale } from 'next-intl';
import { useCallback, memo } from 'react';
import { SetsList, getModalityFields, setTypeKey } from './SetsList';

const REST_PRESETS = [
  { label: '1m', value: 60 },
  { label: '1:30', value: 90 },
  { label: '2m', value: 120 },
  { label: '3m', value: 180 },
] as const;

interface ExerciseCardProps {
  exercise: Exercise;
  exerciseTemplate: ExerciseTemplate | undefined;
  onUpdate: (updates: Partial<Exercise>) => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onAddSet: () => void;
  onUpdateSet: (setIndex: number, updates: any) => void;
  onDeleteSet: (setIndex: number) => void;
  onReorderSets: (oldIndex: number, newIndex: number) => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  readOnly?: boolean;
  showRpe?: boolean;
  lastWorkoutExercise?: Exercise | null;
  lastWorkoutDate?: string | null;
}

export const ExerciseCard = memo(function ExerciseCard({
  exercise,
  exerciseTemplate,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown,
  onAddSet,
  onUpdateSet,
  onDeleteSet,
  onReorderSets,
  isExpanded = false,
  onToggleExpand,
  readOnly,
  showRpe,
  lastWorkoutExercise,
  lastWorkoutDate,
}: ExerciseCardProps) {
  const t = useTranslations('routines');
  const locale = useLocale();

  const restSeconds = exercise.rest_seconds ?? 0;
  const displayMinutes = Math.floor(restSeconds / 60);
  const displaySeconds = restSeconds % 60;

  const setRestSeconds = useCallback(
    (value: number) => {
      const clamped = Math.max(0, Math.min(3600, value));
      onUpdate({ rest_seconds: clamped || null });
    },
    [onUpdate],
  );

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: exercise.id,
    data: {
      type: 'exercise',
      exercise,
    },
    disabled: readOnly,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition: isDragging ? undefined : transition,
    opacity: isDragging ? 0.3 : 1,
    willChange: isDragging ? ('transform' as const) : undefined,
  };

  return (
    <div ref={setNodeRef} style={style} className="border rounded-lg bg-card overflow-hidden">
      {/* Header */}
      <div className="flex items-start gap-2 p-3 bg-muted/30 border-b">
        {!readOnly && (
          <div
            className={
              isDragging ? 'cursor-default mt-1' : 'cursor-grab active:cursor-grabbing mt-1'
            }
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-5 w-5 text-muted-foreground" />
          </div>
        )}

        <Button
          variant="ghost"
          size="sm"
          className="p-0 h-8 w-8"
          onClick={onToggleExpand}
          aria-label={isExpanded ? 'Collapse' : 'Expand'}
          aria-expanded={isExpanded}
        >
          {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </Button>

        <div className="flex items-center gap-2 flex-1 min-w-0">
          {exerciseTemplate?.image_url ? (
            <Image
              src={exerciseTemplate.image_url}
              alt={exerciseTemplate.name}
              width={32}
              height={32}
              className="w-8 h-8 rounded-full object-cover flex-shrink-0"
              draggable={false}
            />
          ) : (
            <div
              className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0"
              aria-hidden="true"
            >
              <Dumbbell className="h-4 w-4 text-muted-foreground/60" />
            </div>
          )}
          <div className="min-w-0 flex-1 flex items-center gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg font-normal text-muted-foreground">
                #{exercise.index + 1}
              </span>
              <span className="text-lg font-normal text-muted-foreground truncate">
                {exerciseTemplate?.name || 'Unknown Exercise'}
              </span>
            </div>
            {lastWorkoutExercise && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground shrink-0"
                    aria-label={t('last_workout_history')}
                  >
                    <History className="h-3.5 w-3.5" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-72 p-3" side="bottom" align="start">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{t('last_workout')}</p>
                      {lastWorkoutDate && (
                        <p className="text-xs text-muted-foreground">
                          {new Date(lastWorkoutDate).toLocaleDateString(locale)}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1">
                      {lastWorkoutExercise.sets
                        .slice()
                        .sort((a, b) => a.index - b.index)
                        .map((set, idx) => {
                          const fields = getModalityFields(exerciseTemplate?.modality as any);
                          const parts: string[] = [];
                          if (fields.load && set.load_in_grams != null)
                            parts.push(`${set.load_in_grams / 1000} kg`);
                          if (fields.reps && set.reps != null) parts.push(`${set.reps} reps`);
                          if (fields.duration && set.duration_in_seconds != null) {
                            const m = Math.floor(set.duration_in_seconds / 60);
                            const s = set.duration_in_seconds % 60;
                            parts.push(`${m}:${String(s).padStart(2, '0')}`);
                          }
                          if (fields.distance && set.distance_in_millimeters != null)
                            parts.push(`${set.distance_in_millimeters / 1000} m`);
                          if (set.rpe != null) parts.push(`RPE ${set.rpe}`);
                          return (
                            <div key={set.id} className="flex items-center gap-2 text-xs">
                              <span className="text-muted-foreground w-8">#{idx + 1}</span>
                              <span className="text-muted-foreground">
                                {t(setTypeKey(set.type) as any)}
                              </span>
                              <span>{parts.join(' · ') || '—'}</span>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )}
          </div>
        </div>

        {!readOnly && (
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={onMoveUp}
              disabled={!onMoveUp}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground disabled:opacity-30"
              aria-label="Move up"
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onMoveDown}
              disabled={!onMoveDown}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground disabled:opacity-30"
              aria-label="Move down"
            >
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onDelete}
              className="h-8 w-8 p-0 text-destructive hover:text-destructive"
              aria-label="Delete exercise"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Collapsible Content */}
      {isExpanded && (
        <div className="p-4 space-y-4">
          {/* Exercise Details */}
          <div className="space-y-3">
            <div>
              <label className="text-sm font-normal mb-1.5 block">{t('exercise_title')}</label>
              <Input
                value={exercise.title}
                onChange={(e) => onUpdate({ title: e.target.value })}
                placeholder={exerciseTemplate?.name || ''}
                readOnly={readOnly}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {readOnly && !exercise.notes ? null : (
                <div>
                  <label className="text-sm font-normal mb-1.5 block">{t('notes')}</label>
                  {readOnly ? (
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {exercise.notes}
                    </p>
                  ) : (
                    <Textarea
                      value={exercise.notes}
                      onChange={(e: any) => onUpdate({ notes: e.target.value })}
                      placeholder={t('exercise_notes_placeholder')}
                      rows={4}
                      style={{
                        fieldSizing: 'fixed',
                        background: 'var(--background)',
                        borderColor: 'var(--border)',
                      }}
                      className="min-h-0 !shadow-none ring-offset-background focus-visible:!ring-2 focus-visible:!ring-ring focus-visible:!ring-offset-2"
                    />
                  )}
                </div>
              )}

              <div>
                <label className="text-sm font-normal mb-1.5 block">{t('rest_time')}</label>
                {readOnly ? (
                  <p className="text-sm text-muted-foreground">
                    {displayMinutes}
                    {t('minutes_short')} : {String(displaySeconds).padStart(2, '0')}
                    {t('seconds_short')}
                  </p>
                ) : (
                  <div className="inline-flex flex-col items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-9 px-2.5 shrink-0 text-xs font-normal"
                        disabled={restSeconds <= 0}
                        onClick={() => setRestSeconds(restSeconds - 30)}
                      >
                        -30s
                      </Button>
                      <div className="relative">
                        <Input
                          type="number"
                          defaultValue={displayMinutes}
                          key={`rest-min-${exercise.rest_seconds}`}
                          onBlur={(e) => {
                            const mins = Math.max(0, Math.min(60, parseInt(e.target.value) || 0));
                            setRestSeconds(mins * 60 + displaySeconds);
                          }}
                          onInput={(e) => {
                            const inp = e.target as HTMLInputElement;
                            if (inp.value.length > 2) inp.value = inp.value.slice(0, 2);
                          }}
                          className="w-20 h-9 text-xs pr-7"
                          min={0}
                          max={60}
                        />
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground pointer-events-none">
                          min
                        </span>
                      </div>
                      <span className="text-muted-foreground font-medium">:</span>
                      <div className="relative">
                        <Input
                          type="number"
                          defaultValue={String(displaySeconds).padStart(2, '0')}
                          key={`rest-sec-${exercise.rest_seconds}`}
                          onBlur={(e) => {
                            const secs = Math.max(0, Math.min(59, parseInt(e.target.value) || 0));
                            setRestSeconds(displayMinutes * 60 + secs);
                          }}
                          onInput={(e) => {
                            const inp = e.target as HTMLInputElement;
                            if (inp.value.length > 2) inp.value = inp.value.slice(0, 2);
                          }}
                          className="w-20 h-9 text-xs pr-7"
                          min={0}
                          max={59}
                        />
                        <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground pointer-events-none">
                          sec
                        </span>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-9 px-2.5 shrink-0 text-xs font-normal"
                        disabled={restSeconds >= 3600}
                        onClick={() => setRestSeconds(restSeconds + 30)}
                      >
                        +30s
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 justify-center">
                      {REST_PRESETS.map((preset) => (
                        <Button
                          key={preset.value}
                          type="button"
                          size="sm"
                          variant={exercise.rest_seconds === preset.value ? 'default' : 'outline'}
                          className="h-7 px-2.5 text-xs"
                          onClick={() => onUpdate({ rest_seconds: preset.value })}
                        >
                          {preset.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sets Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-normal">
                {t('sets')} ({exercise.sets?.length ?? 0})
              </label>
              {!readOnly && (
                <Button size="sm" variant="outline" onClick={onAddSet} className="h-8">
                  <Plus className="h-4 w-4 mr-1" />
                  {t('add_set')}
                </Button>
              )}
            </div>

            <SetsList
              sets={exercise.sets ?? []}
              onUpdateSet={onUpdateSet}
              onDeleteSet={onDeleteSet}
              onReorderSets={onReorderSets}
              readOnly={readOnly}
              modality={exerciseTemplate?.modality}
              showRpe={showRpe}
              lastWorkoutSets={lastWorkoutExercise?.sets ?? null}
            />
          </div>
        </div>
      )}
    </div>
  );
});
