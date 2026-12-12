'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CreateRoutine,
  CreateSet,
  Exercise,
  Routine,
  Set as ExerciseSet,
  Workout,
} from '@/models/routine';
import { ExerciseTemplate } from '@/models/exercise';
import { SetType, ExerciseModality } from '@/constants/enums';
import { getModalityFields } from './SetsList';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  DragOverEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { ExerciseTemplateList } from './ExerciseTemplateList';
import { RoutineExercisesList } from './RoutineExercisesList';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useTranslations } from 'next-intl';
import { Save, Loader2, Info } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'sonner';
import { validateRoutineSets } from '@/lib/routineValidation';

interface RoutineBuilderProps {
  initialRoutine?: Routine;
  onSave?: (routine: RoutineSavePayload) => Promise<void>;
  isSaving?: boolean;
  readOnly?: boolean;
  lastWorkout?: Workout | null;
}

type RoutineSaveSet = CreateSet & { id?: string };
type RoutineSaveExercise = Omit<CreateRoutine['exercises'][number], 'sets'> & {
  id?: string;
  sets: RoutineSaveSet[];
};
type RoutineSavePayload = Omit<CreateRoutine, 'exercises'> & {
  exercises: RoutineSaveExercise[];
};

export function RoutineBuilder({
  initialRoutine,
  onSave,
  isSaving = false,
  readOnly,
  lastWorkout,
}: RoutineBuilderProps) {
  const t = useTranslations('routines');
  const [title, setTitle] = useState(initialRoutine?.title || '');
  const [exercises, setExercises] = useState<Exercise[]>(
    initialRoutine?.exercises
      ?.map((ex) => ({
        ...ex,
        sets: (ex.sets ?? []).sort((a, b) => a.index - b.index),
      }))
      .sort((a, b) => a.index - b.index) || [],
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeTemplate, setActiveTemplate] = useState<ExerciseTemplate | null>(null);
  const [dropIndicatorIndex, setDropIndicatorIndex] = useState<number | null>(null);
  const [expandedExercises, setExpandedExercises] = useState<Set<string>>(new Set());
  const [showRpe, setShowRpe] = useState(false);
  const lastDropIndex = useRef<number | null>(null);
  // dnd-kit's DragOverlay is position: fixed but renders in place in the DOM;
  // if an ancestor (e.g. a Dialog with a centering transform) has a CSS
  // transform, that becomes the containing block for `fixed`, so the overlay
  // ends up anchored to the ancestor's box instead of the viewport. Portal it
  // to document.body so the drag ghost always tracks the real pointer position.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Track IDs that came from the backend so we can distinguish them from client-generated ones
  const backendExerciseIds = useRef<Set<string>>(
    new Set(initialRoutine?.exercises?.map((e) => e.id) || []),
  );
  const backendSetIds = useRef<Set<string>>(
    new Set(initialRoutine?.exercises?.flatMap((e) => e.sets?.map((s) => s.id) || []) || []),
  );

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: {
        distance: 10,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 8,
      },
    }),
  );

  // Create a new exercise from a template
  const createExerciseFromTemplate = (template: ExerciseTemplate, index: number): Exercise => {
    return {
      id: uuidv4(),
      index,
      title: template.name,
      notes: '',
      rest_seconds: null,
      sets: [],
      exercise_template_id: template.id,
      exercise_template: {
        id: template.id,
        name: template.name,
        description: template.description,
        modality: template.modality,
        primary_muscle_groups: template.primary_muscle_groups,
        secondary_muscle_groups: template.secondary_muscle_groups,
      },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deleted_at: null,
    };
  };

  // Create a new set
  const createSet = (exerciseId: string, index: number): ExerciseSet => {
    return {
      id: uuidv4(),
      index,
      type: SetType.Normal,
      exercise_id: exerciseId,
      load_in_grams: null,
      reps: null,
      distance_in_millimeters: null,
      duration_in_seconds: null,
      rpe: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deleted_at: null,
    };
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
    if (event.active.data.current?.type === 'template') {
      setActiveTemplate(event.active.data.current.template as ExerciseTemplate);
    }
    setExpandedExercises(new Set());
  };

  const getInsertIndex = (over: DragOverEvent['over'], active: DragOverEvent['active']): number => {
    if (!over) return exercises.length;

    // Dedicated start zone → always insert at beginning
    if (over.id === 'routine-exercises-start-zone') {
      return 0;
    }

    // Dedicated end zone → always insert at end
    if (over.id === 'routine-exercises-end-zone') {
      return exercises.length;
    }

    const overData = over.data.current;
    if (overData?.type === 'exercise') {
      const index = exercises.findIndex((e) => e.id === over.id);
      // Compare the dragged item's center Y with the hovered exercise's center Y.
      // This eliminates flicker at the boundary between two exercises because:
      //   - Over exercise A, pointer below center → index A+1
      //   - Over exercise B, pointer above center → index B (== A+1)
      // Both resolve to the same index.
      const overRect = over.rect;
      const translated = active.rect.current.translated;
      if (overRect && translated) {
        // Use 65% threshold instead of 50% so the "insert before" zone is larger
        // and feels more natural — you don't have to hover as high above the card
        const overThresholdY = overRect.top + overRect.height * 0.65;
        const activeMidY = translated.top + translated.height / 2;
        if (activeMidY > overThresholdY) {
          return index + 1;
        }
      }
      return index;
    }

    // Main container fallback
    return exercises.length;
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { over, active } = event;
    const activeData = active.data.current;

    if (activeData?.type === 'template' && over) {
      if (over.id === 'exercise-templates-sidebar') {
        lastDropIndex.current = null;
        setDropIndicatorIndex(null);
        return;
      }

      const overData = over.data.current;
      const isValidDropZone =
        overData?.type === 'exercise' ||
        over.id === 'routine-exercises-droppable' ||
        over.id === 'routine-exercises-start-zone' ||
        over.id === 'routine-exercises-end-zone';

      if (isValidDropZone) {
        const newIndex = getInsertIndex(over, active);
        // Only update state if the index actually changed — prevents unnecessary re-renders
        if (newIndex !== lastDropIndex.current) {
          lastDropIndex.current = newIndex;
          setDropIndicatorIndex(newIndex);
        }
      } else {
        lastDropIndex.current = null;
        setDropIndicatorIndex(null);
      }
    } else {
      lastDropIndex.current = null;
      setDropIndicatorIndex(null);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setActiveTemplate(null);
    setDropIndicatorIndex(null);
    lastDropIndex.current = null;

    if (!over) return;

    const activeData = active.data.current;
    const overData = over.data.current;

    // Case 1: Dragging a template to create new exercise
    if (activeData?.type === 'template') {
      const template = activeData.template as ExerciseTemplate;

      if (over.id === 'exercise-templates-sidebar') {
        return;
      }

      const isValidDrop =
        overData?.type === 'exercise' ||
        over.id === 'routine-exercises-droppable' ||
        over.id === 'routine-exercises-start-zone' ||
        over.id === 'routine-exercises-end-zone';

      if (!isValidDrop) {
        return;
      }

      // Use the same midpoint logic as handleDragOver for consistent placement
      const insertIndex = getInsertIndex(over, active);

      const newExercise = createExerciseFromTemplate(template, insertIndex);

      setExercises((prev) => {
        const newExercises = [...prev];
        newExercises.splice(insertIndex, 0, newExercise);
        return newExercises.map((e, idx) => ({ ...e, index: idx }));
      });
      return;
    }

    // Case 2: Reordering exercises
    if (activeData?.type === 'exercise' && active.id !== over.id) {
      setExercises((prev) => {
        const oldIndex = prev.findIndex((e) => e.id === active.id);
        const newIndex = prev.findIndex((e) => e.id === over.id);

        const reordered = arrayMove(prev, oldIndex, newIndex);
        return reordered.map((e, idx) => ({ ...e, index: idx }));
      });
    }
  };

  const handleMoveExercise = useCallback((exerciseIndex: number, direction: 'up' | 'down') => {
    setExercises((prev) => {
      const targetIndex = direction === 'up' ? exerciseIndex - 1 : exerciseIndex + 1;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const reordered = arrayMove(prev, exerciseIndex, targetIndex);
      return reordered.map((e, idx) => ({ ...e, index: idx }));
    });
  }, []);

  const handleUpdateExercise = useCallback((exerciseIndex: number, updates: Partial<Exercise>) => {
    setExercises((prev) =>
      prev.map((e, idx) =>
        idx === exerciseIndex ? { ...e, ...updates, updated_at: new Date().toISOString() } : e,
      ),
    );
  }, []);

  const handleDeleteExercise = useCallback((exerciseIndex: number) => {
    setExercises((prev) => {
      const filtered = prev.filter((_, idx) => idx !== exerciseIndex);
      // Update indices
      return filtered.map((e, idx) => ({ ...e, index: idx }));
    });
  }, []);

  const handleAddSet = useCallback((exerciseIndex: number) => {
    setExercises((prev) =>
      prev.map((e, idx) => {
        if (idx === exerciseIndex) {
          const newSet = createSet(e.id, e.sets.length);
          return { ...e, sets: [...e.sets, newSet], updated_at: new Date().toISOString() };
        }
        return e;
      }),
    );
  }, []);

  const handleUpdateSet = useCallback(
    (exerciseIndex: number, setIndex: number, updates: Partial<ExerciseSet>) => {
      setExercises((prev) =>
        prev.map((e, eIdx) => {
          if (eIdx === exerciseIndex) {
            return {
              ...e,
              sets: e.sets.map((s, sIdx) =>
                sIdx === setIndex ? { ...s, ...updates, updated_at: new Date().toISOString() } : s,
              ),
              updated_at: new Date().toISOString(),
            };
          }
          return e;
        }),
      );
    },
    [],
  );

  const handleDeleteSet = useCallback((exerciseIndex: number, setIndex: number) => {
    setExercises((prev) =>
      prev.map((e, eIdx) => {
        if (eIdx === exerciseIndex) {
          const filtered = e.sets.filter((_, sIdx) => sIdx !== setIndex);
          return {
            ...e,
            sets: filtered.map((s, idx) => ({ ...s, index: idx })),
            updated_at: new Date().toISOString(),
          };
        }
        return e;
      }),
    );
  }, []);

  const handleReorderSets = useCallback(
    (exerciseIndex: number, oldIndex: number, newIndex: number) => {
      setExercises((prev) =>
        prev.map((e, eIdx) => {
          if (eIdx === exerciseIndex) {
            const reordered = arrayMove(e.sets, oldIndex, newIndex);
            return {
              ...e,
              sets: reordered.map((s, idx) => ({ ...s, index: idx })),
              updated_at: new Date().toISOString(),
            };
          }
          return e;
        }),
      );
    },
    [],
  );

  const handleToggleExpand = useCallback((exerciseId: string) => {
    setExpandedExercises((prev) => {
      const next = new Set(prev);
      if (next.has(exerciseId)) next.delete(exerciseId);
      else next.add(exerciseId);
      return next;
    });
  }, []);

  const handleSave = async () => {
    const routine: RoutineSavePayload = {
      title,
      exercises: exercises.map((e, idx) => {
        const modality = (e.exercise_template?.modality || e.exerciseTemplate?.modality) as
          | ExerciseModality
          | undefined;
        const fields = getModalityFields(modality);
        return {
          // Only include ID if it's a real backend ID, not a client-generated UUID
          ...(backendExerciseIds.current.has(e.id) ? { id: e.id } : {}),
          index: idx,
          title: e.title,
          notes: e.notes,
          rest_seconds: e.rest_seconds ?? null,
          exercise_template_id: e.exercise_template_id,
          sets: e.sets.map((s, sIdx) => ({
            ...(backendSetIds.current.has(s.id) ? { id: s.id } : {}),
            index: sIdx,
            type: s.type,
            load_in_grams: fields.load ? (s.load_in_grams ?? 0) : null,
            reps: fields.reps ? (s.reps ?? 0) : null,
            distance_in_millimeters: fields.distance ? (s.distance_in_millimeters ?? 0) : null,
            duration_in_seconds: fields.duration ? (s.duration_in_seconds ?? 0) : null,
            rpe: showRpe ? (s.rpe ?? null) : null,
            prescription_target_type:
              s.prescription_target_type === 'percent_1rm' ? 'percent_1rm' : null,
            prescribed_min_reps: s.prescribed_min_reps ?? null,
            prescribed_max_reps: s.prescribed_max_reps ?? null,
            prescribed_percent_1rm:
              s.prescription_target_type === 'percent_1rm'
                ? (s.prescribed_percent_1rm ?? null)
                : null,
          })),
        };
      }),
    };

    // Catch UI-producible rule violations before hitting the backend; its 400
    // remains the safety net for anything not covered here.
    const error = validateRoutineSets(routine.exercises);
    if (error) {
      toast.error(t(error.key, error.values));
      return;
    }

    await onSave?.(routine);
  };

  const header = (
    <div className="border-b p-4 bg-background">
      <div className="flex items-center justify-center gap-3 max-w-4xl mx-auto">
        <span className="text-xl font-normal text-foreground whitespace-nowrap shrink-0">
          {t('routine_name')}
        </span>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('routine_title_placeholder')}
          className="font-normal h-9 max-w-md"
          readOnly={readOnly}
        />
        {!readOnly && (
          <>
            <Button onClick={handleSave} disabled={isSaving || !title.trim()}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {t('saving')}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {t('save')}
                </>
              )}
            </Button>
            <div className="flex items-center gap-2">
              <Switch id="show-rpe" checked={showRpe} onCheckedChange={setShowRpe} />
              <label
                htmlFor="show-rpe"
                className="text-sm text-muted-foreground cursor-pointer select-none"
              >
                {t('show_rpe')}
              </label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5 p-0 text-muted-foreground hover:text-foreground hover:bg-transparent"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-64 z-[100]">
                    <p>{t('rpe_tooltip')}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </>
        )}
      </div>
    </div>
  );

  const exercisesList = (
    <RoutineExercisesList
      exercises={exercises}
      activeTemplateName={activeTemplate?.name}
      onUpdateExercise={handleUpdateExercise}
      onDeleteExercise={handleDeleteExercise}
      onMoveExercise={handleMoveExercise}
      onAddSet={handleAddSet}
      onUpdateSet={handleUpdateSet}
      onDeleteSet={handleDeleteSet}
      onReorderSets={handleReorderSets}
      dropIndicatorIndex={dropIndicatorIndex}
      activeId={activeId}
      expandedExercises={expandedExercises}
      onToggleExpand={handleToggleExpand}
      readOnly={readOnly}
      showRpe={showRpe}
      lastWorkout={lastWorkout}
    />
  );

  if (readOnly) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <div className="flex-1 min-h-0 flex flex-col">
            {header}
            <div className="flex-1 min-h-0 overflow-hidden">{exercisesList}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Main Content */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          {/* Left Area - Routine Info & Exercises */}
          <div className="flex-1 min-h-0 flex flex-col border-r">
            {header}

            {/* Routine Exercises */}
            <div className="flex-1 min-h-0 overflow-hidden">{exercisesList}</div>
          </div>

          {/* Right Sidebar - Exercise Templates */}
          <div className="w-96 flex-shrink-0 bg-muted/30 h-full">
            <ExerciseTemplateList />
          </div>

          {(() => {
            const overlay = (
              <DragOverlay dropAnimation={null}>
                {activeId && activeId.startsWith('template-') ? (
                  <div className="p-4 border-2 border-primary rounded-lg bg-card shadow-2xl rotate-3 scale-105">
                    <p className="font-normal text-base">{activeTemplate?.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">{t('drop_to_add')}</p>
                  </div>
                ) : activeId ? (
                  <div className="p-4 border-2 border-primary rounded-lg bg-card shadow-2xl opacity-80">
                    <p className="font-normal text-base">
                      {exercises.find((e) => e.id === activeId)?.title}
                    </p>
                  </div>
                ) : null}
              </DragOverlay>
            );
            return mounted ? createPortal(overlay, document.body) : overlay;
          })()}
        </DndContext>
      </div>
    </div>
  );
}
