'use client';

import { memo, useMemo } from 'react';
import { Exercise, Set as ExerciseSet, Workout } from '@/models/routine';
import { ExerciseTemplate } from '@/models/exercise';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { Dumbbell } from 'lucide-react';
import { ExerciseCard } from './ExerciseCard';
import { useTranslations } from 'next-intl';

interface GhostExerciseProps {
  templateName: string;
}

function GhostExercise({ templateName }: GhostExerciseProps) {
  const t = useTranslations('routines');
  return (
    <div
      className="grid transition-[grid-template-rows] duration-200 ease-out"
      style={{ gridTemplateRows: '1fr' }}
    >
      <div className="overflow-hidden">
        <div className="border-2 border-dashed border-primary/60 rounded-lg bg-primary/5 my-2 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center gap-2 px-3 py-2.5">
            <span className="text-base font-light text-primary/70">{templateName}</span>
            <span className="text-xs text-muted-foreground">{t('drop_to_add')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface RoutineExercisesListProps {
  exercises: Exercise[];
  activeTemplateName?: string;
  onUpdateExercise: (exerciseIndex: number, updates: Partial<Exercise>) => void;
  onDeleteExercise: (exerciseIndex: number) => void;
  onMoveExercise: (exerciseIndex: number, direction: 'up' | 'down') => void;
  onAddSet: (exerciseIndex: number) => void;
  onUpdateSet: (exerciseIndex: number, setIndex: number, updates: Partial<ExerciseSet>) => void;
  onDeleteSet: (exerciseIndex: number, setIndex: number) => void;
  onReorderSets: (exerciseIndex: number, oldIndex: number, newIndex: number) => void;
  dropIndicatorIndex?: number | null;
  activeId?: string | null;
  expandedExercises: Set<string>;
  onToggleExpand: (exerciseId: string) => void;
  readOnly?: boolean;
  showRpe?: boolean;
  lastWorkout?: Workout | null;
}

export const RoutineExercisesList = memo(function RoutineExercisesList({
  exercises,
  activeTemplateName,
  onUpdateExercise,
  onDeleteExercise,
  onMoveExercise,
  onAddSet,
  onUpdateSet,
  onDeleteSet,
  onReorderSets,
  dropIndicatorIndex,
  activeId,
  expandedExercises,
  onToggleExpand,
  readOnly,
  showRpe,
  lastWorkout,
}: RoutineExercisesListProps) {
  const t = useTranslations('routines');
  const { setNodeRef } = useDroppable({
    id: 'routine-exercises-droppable',
  });

  const { setNodeRef: setStartDropRef } = useDroppable({
    id: 'routine-exercises-start-zone',
  });

  const { setNodeRef: setEndDropRef } = useDroppable({
    id: 'routine-exercises-end-zone',
  });

  const getExerciseTemplate = (exercise: Exercise) => {
    return (exercise.exercise_template || exercise.exerciseTemplate) as
      | ExerciseTemplate
      | undefined;
  };

  const getLastWorkoutExercise = (exercise: Exercise) => {
    if (!lastWorkout) return null;
    return (
      lastWorkout.exercises?.find(
        (e) => e.exercise_template_id === exercise.exercise_template_id,
      ) ?? null
    );
  };

  const getDraggedTemplateName = () => activeTemplateName || 'Exercise';

  // Stable per-exercise callbacks keyed by exercise ID — prevents ExerciseCard memo from
  // breaking when only dropIndicatorIndex changes (which doesn't affect exercises array)
  const exerciseCallbacks = useMemo(() => {
    return exercises.reduce<
      Record<
        string,
        {
          onUpdate: (updates: Partial<Exercise>) => void;
          onDelete: () => void;
          onMoveUp: (() => void) | undefined;
          onMoveDown: (() => void) | undefined;
          onAddSet: () => void;
          onUpdateSet: (setIndex: number, updates: Partial<ExerciseSet>) => void;
          onDeleteSet: (setIndex: number) => void;
          onReorderSets: (oldIdx: number, newIdx: number) => void;
          onToggleExpand: () => void;
        }
      >
    >((acc, exercise, index) => {
      acc[exercise.id] = {
        onUpdate: (updates) => onUpdateExercise(index, updates),
        onDelete: () => onDeleteExercise(index),
        onMoveUp: index > 0 ? () => onMoveExercise(index, 'up') : undefined,
        onMoveDown: index < exercises.length - 1 ? () => onMoveExercise(index, 'down') : undefined,
        onAddSet: () => onAddSet(index),
        onUpdateSet: (setIndex, updates) => onUpdateSet(index, setIndex, updates),
        onDeleteSet: (setIndex) => onDeleteSet(index, setIndex),
        onReorderSets: (oldIdx, newIdx) => onReorderSets(index, oldIdx, newIdx),
        onToggleExpand: () => onToggleExpand(exercise.id),
      };
      return acc;
    }, {});
  }, [
    exercises,
    onUpdateExercise,
    onDeleteExercise,
    onMoveExercise,
    onAddSet,
    onUpdateSet,
    onDeleteSet,
    onReorderSets,
    onToggleExpand,
  ]);

  if (exercises.length === 0) {
    return (
      <div className="h-full overflow-y-auto scrollbar-thin">
        <div ref={readOnly ? undefined : setNodeRef} className="min-h-full p-6 flex flex-col">
          <div className="max-w-4xl mx-auto w-full">
            {!readOnly && dropIndicatorIndex === 0 ? (
              <GhostExercise templateName={getDraggedTemplateName()} />
            ) : (
              <div className="border-2 border-dashed border-muted-foreground/30 rounded-lg p-8 transition-colors hover:border-primary/50">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                    <Dumbbell className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-light mb-2">{t('no_exercises_in_routine')}</h3>
                  {!readOnly && (
                    <p className="text-sm text-muted-foreground">{t('drag_exercises_to_start')}</p>
                  )}
                </div>
              </div>
            )}
          </div>
          {!readOnly && <div className="flex-1 min-h-[150px]" />}
        </div>
      </div>
    );
  }

  const exerciseCards = (
    <div className="space-y-4 max-w-4xl mx-auto w-full">
      {exercises.map((exercise, index) => (
        <div key={exercise.id}>
          {/* Show ghost exercise before this exercise (skip 0, handled by start zone) */}
          {!readOnly && dropIndicatorIndex === index && index > 0 && (
            <GhostExercise templateName={getDraggedTemplateName()} />
          )}

          <ExerciseCard
            exercise={exercise}
            exerciseTemplate={getExerciseTemplate(exercise)}
            onUpdate={exerciseCallbacks[exercise.id].onUpdate}
            onDelete={exerciseCallbacks[exercise.id].onDelete}
            onMoveUp={exerciseCallbacks[exercise.id].onMoveUp}
            onMoveDown={exerciseCallbacks[exercise.id].onMoveDown}
            onAddSet={exerciseCallbacks[exercise.id].onAddSet}
            onUpdateSet={exerciseCallbacks[exercise.id].onUpdateSet}
            onDeleteSet={exerciseCallbacks[exercise.id].onDeleteSet}
            onReorderSets={exerciseCallbacks[exercise.id].onReorderSets}
            isExpanded={expandedExercises.has(exercise.id)}
            onToggleExpand={exerciseCallbacks[exercise.id].onToggleExpand}
            readOnly={readOnly}
            showRpe={showRpe}
            lastWorkoutExercise={getLastWorkoutExercise(exercise)}
            lastWorkoutDate={lastWorkout?.start_time ?? null}
          />
        </div>
      ))}
    </div>
  );

  if (readOnly) {
    return (
      <div className="h-full overflow-y-auto scrollbar-thin">
        <div className="min-h-full p-6 flex flex-col">{exerciseCards}</div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div ref={setNodeRef} className="min-h-full p-6 flex flex-col">
        {/* Drop zone for adding at the start */}
        <div ref={setStartDropRef} className="max-w-4xl mx-auto w-full min-h-[24px]">
          {dropIndicatorIndex === 0 && <GhostExercise templateName={getDraggedTemplateName()} />}
        </div>

        <SortableContext items={exercises.map((e) => e.id)} strategy={verticalListSortingStrategy}>
          {exerciseCards}
        </SortableContext>

        {/* Drop zone for adding at the end - always visible and easy to target */}
        <div ref={setEndDropRef} className="flex-1 min-h-[150px] max-w-4xl mx-auto w-full mt-4">
          {dropIndicatorIndex === exercises.length && (
            <GhostExercise templateName={getDraggedTemplateName()} />
          )}
        </div>
      </div>
    </div>
  );
});
