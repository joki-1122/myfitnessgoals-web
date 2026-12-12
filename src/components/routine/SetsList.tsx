'use client';

import { memo } from 'react';
import { cn } from '@/lib/utils';
import { Set } from '@/models/routine';
import { ExerciseModality, SetType } from '@/constants/enums';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';

/**
 * Max input lengths — derived from routine.schema.ts max values:
 * load_in_grams: 1,000,000 → 1000 kg → 7 chars with decimals
 * reps: 999 → 3 digits
 * duration_in_seconds: 86400 (24h) → 1440 min → 3 digits, 59 sec → 2 digits
 * distance_in_millimeters: 1,000,000,000 → 1,000,000 m → 8 chars with decimals
 * rpe: 10 → 2 digits
 */
const SET_LIMITS = {
  load_kg: 7,
  reps: 3,
  duration_min: 3,
  duration_sec: 2,
  distance_m: 8,
  rpe: 2,
} as const;

/** Caps input value length — use as onInput handler for number inputs */
function limitInputLength(e: React.FormEvent<HTMLInputElement>, maxLength: number) {
  const input = e.target as HTMLInputElement;
  if (input.value.length > maxLength) {
    input.value = input.value.slice(0, maxLength);
  }
}

export function setTypeKey(type: SetType): string {
  switch (type) {
    case SetType.WarmUp:
      return 'set_type_warm_up';
    case SetType.Normal:
      return 'set_type_normal';
    case SetType.Failure:
      return 'set_type_failure';
    case SetType.Drop:
      return 'set_type_drop';
    default:
      return 'set_type_normal';
  }
}

export function getModalityFields(modality?: ExerciseModality) {
  switch (modality) {
    case ExerciseModality.WeightAndReps:
      return { load: true, reps: true, duration: false, distance: false };
    case ExerciseModality.BodyweightReps:
      return { load: false, reps: true, duration: false, distance: false };
    case ExerciseModality.WeightedBodyweight:
      return { load: true, reps: true, duration: false, distance: false };
    case ExerciseModality.AssistedBodyweight:
      return { load: true, reps: true, duration: false, distance: false };
    case ExerciseModality.Duration:
      return { load: false, reps: false, duration: true, distance: false };
    case ExerciseModality.DurationAndWeight:
      return { load: true, reps: false, duration: true, distance: false };
    case ExerciseModality.DistanceAndDuration:
      return { load: false, reps: false, duration: true, distance: true };
    case ExerciseModality.WeightAndDistance:
      return { load: true, reps: false, duration: false, distance: true };
    default:
      return { load: true, reps: true, duration: false, distance: false };
  }
}

interface SetCardProps {
  set: Set;
  index: number;
  onUpdate: (updates: Partial<Set>) => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  readOnly?: boolean;
  modality?: ExerciseModality;
  showRpe?: boolean;
  lastWorkoutSet?: Set | null;
  hasLastWorkout?: boolean;
}

function SetCard({
  set,
  index,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown,
  readOnly,
  modality,
  showRpe,
  lastWorkoutSet,
  hasLastWorkout,
}: SetCardProps) {
  const t = useTranslations('routines');
  const fields = getModalityFields(modality);

  const isPercentMode = set.prescription_target_type === 'percent_1rm';
  const isRangeMode = set.prescribed_min_reps != null;

  const toggleWeightMode = (value: string) => {
    if (value === 'percent') {
      onUpdate({
        prescription_target_type: 'percent_1rm',
        prescribed_percent_1rm: null,
        load_in_grams: null,
      });
    } else {
      onUpdate({ prescription_target_type: null, prescribed_percent_1rm: null });
    }
  };

  const toggleRepsMode = (value: string) => {
    if (value === 'range') {
      onUpdate({ prescribed_min_reps: set.reps ?? null, prescribed_max_reps: null, reps: null });
    } else {
      onUpdate({
        reps: set.prescribed_min_reps ?? null,
        prescribed_min_reps: null,
        prescribed_max_reps: null,
      });
    }
  };

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: set.id,
    disabled: readOnly,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition: isDragging ? undefined : transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const prevBtn = (label: string, onClick: () => void) =>
    !readOnly ? (
      <button
        type="button"
        onClick={onClick}
        className="text-[10px] text-muted-foreground/60 transition-colors cursor-pointer hover:text-foreground hover:underline"
      >
        {label}
      </button>
    ) : (
      <span className="text-[10px] text-muted-foreground/60">{label}</span>
    );

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 px-3 py-6 border rounded-lg bg-background"
    >
      {!readOnly && (
        <div
          className="cursor-grab active:cursor-grabbing h-9 flex items-center"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4 text-muted-foreground" />
        </div>
      )}

      <span className="text-sm text-muted-foreground w-6 h-9 flex items-center">#{index + 1}</span>

      <Select
        value={set.type}
        onValueChange={(value) => onUpdate({ type: value as SetType })}
        disabled={readOnly}
      >
        <SelectTrigger className="h-9 w-[120px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={SetType.WarmUp}>{t(setTypeKey(SetType.WarmUp) as any)}</SelectItem>
          <SelectItem value={SetType.Normal}>{t(setTypeKey(SetType.Normal) as any)}</SelectItem>
          <SelectItem value={SetType.Failure}>{t(setTypeKey(SetType.Failure) as any)}</SelectItem>
          <SelectItem value={SetType.Drop}>{t(setTypeKey(SetType.Drop) as any)}</SelectItem>
        </SelectContent>
      </Select>

      {/* Load — kg input + [kg|%] pill to toggle % 1RM mode */}
      {fields.load && (
        <div className="flex items-center gap-1.5">
          <div className="relative">
            <Input
              type="number"
              value={
                isPercentMode
                  ? (set.prescribed_percent_1rm ?? '')
                  : set.load_in_grams != null
                    ? set.load_in_grams / 1000
                    : ''
              }
              onChange={(e) => {
                if (isPercentMode) {
                  const n = parseFloat(e.target.value);
                  onUpdate({
                    prescribed_percent_1rm:
                      e.target.value === '' || Number.isNaN(n)
                        ? null
                        : Math.min(200, Math.max(1, n)),
                  });
                } else {
                  const kg = parseFloat(e.target.value);
                  onUpdate({
                    load_in_grams:
                      e.target.value === '' || Number.isNaN(kg) ? null : Math.max(0, kg * 1000),
                  });
                }
              }}
              onInput={(e) => limitInputLength(e, SET_LIMITS.load_kg)}
              placeholder="0"
              className="h-9 w-20 text-xs"
              min={isPercentMode ? 1 : 0}
              max={isPercentMode ? 200 : undefined}
              step={isPercentMode ? 1 : 0.5}
              readOnly={readOnly}
            />
            {!isPercentMode && hasLastWorkout && lastWorkoutSet?.load_in_grams != null && (
              <div className="absolute top-full left-0 right-0 flex justify-center pt-0.5">
                {prevBtn(`${t('prev')}: ${lastWorkoutSet.load_in_grams / 1000} kg`, () =>
                  onUpdate({ load_in_grams: lastWorkoutSet.load_in_grams }),
                )}
              </div>
            )}
          </div>
          {readOnly ? (
            <span className="text-xs text-muted-foreground">{isPercentMode ? '%' : 'kg'}</span>
          ) : (
            <Select value={isPercentMode ? 'percent' : 'kg'} onValueChange={toggleWeightMode}>
              <SelectTrigger className="h-7 w-auto gap-0.5 px-1.5 text-xs border-input">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="kg" className="text-xs">
                  kg
                </SelectItem>
                <SelectItem value="percent" className="text-xs">
                  {t('target_percent_1rm')}
                </SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
      )}

      {/* Reps — input(s) + [reps|range] pill to toggle range mode */}
      {fields.reps && (
        <div className="flex items-center gap-1.5">
          {isRangeMode ? (
            <div className="flex items-center gap-1">
              <Input
                type="number"
                value={set.prescribed_min_reps ?? ''}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  onUpdate({
                    prescribed_min_reps:
                      e.target.value === '' || Number.isNaN(n) ? null : Math.max(0, n),
                  });
                }}
                onInput={(e) => limitInputLength(e, SET_LIMITS.reps)}
                placeholder="8"
                className="h-9 w-14 text-xs"
                min={0}
                readOnly={readOnly}
              />
              <span className="text-xs text-muted-foreground">–</span>
              <Input
                type="number"
                value={set.prescribed_max_reps ?? ''}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  onUpdate({
                    prescribed_max_reps:
                      e.target.value === '' || Number.isNaN(n) ? null : Math.max(0, n),
                  });
                }}
                onInput={(e) => limitInputLength(e, SET_LIMITS.reps)}
                placeholder="12"
                className="h-9 w-14 text-xs"
                min={0}
                readOnly={readOnly}
              />
            </div>
          ) : (
            <div className="relative">
              <Input
                type="number"
                value={set.reps ?? ''}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  onUpdate({
                    reps: e.target.value === '' || Number.isNaN(n) ? null : Math.max(0, n),
                  });
                }}
                onInput={(e) => limitInputLength(e, SET_LIMITS.reps)}
                placeholder="0"
                className="h-9 w-20 text-xs"
                min={0}
                readOnly={readOnly}
              />
              {hasLastWorkout && lastWorkoutSet?.reps != null && (
                <div className="absolute top-full left-0 right-0 flex justify-center pt-0.5">
                  {prevBtn(`${t('prev')}: ${lastWorkoutSet.reps} ${t('reps_short')}`, () =>
                    onUpdate({ reps: lastWorkoutSet.reps }),
                  )}
                </div>
              )}
            </div>
          )}
          {readOnly ? (
            <span className="text-xs text-muted-foreground">
              {isRangeMode ? t('reps_range_short') : t('reps_short')}
            </span>
          ) : (
            <Select value={isRangeMode ? 'range' : 'fixed'} onValueChange={toggleRepsMode}>
              <SelectTrigger className="h-7 w-auto gap-0.5 px-1.5 text-xs border-input">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fixed" className="text-xs">
                  {t('target_fixed_reps')}
                </SelectItem>
                <SelectItem value="range" className="text-xs">
                  {t('target_rep_range')}
                </SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
      )}

      {/* Duration (MM:SS) */}
      {fields.duration && (
        <div className="relative">
          <div className="flex items-center gap-0.5">
            <div className="relative">
              <Input
                type="number"
                value={
                  set.duration_in_seconds != null ? Math.floor(set.duration_in_seconds / 60) : ''
                }
                onChange={(e) => {
                  const mins =
                    e.target.value !== '' ? Math.max(0, parseInt(e.target.value, 10) || 0) : 0;
                  const currentSecs = (set.duration_in_seconds ?? 0) % 60;
                  const total = mins * 60 + currentSecs;
                  onUpdate({
                    duration_in_seconds:
                      mins === 0 && currentSecs === 0 && e.target.value === '' ? null : total,
                  });
                }}
                placeholder="0"
                className="h-9 w-20 text-xs pr-7"
                min={0}
                readOnly={readOnly}
                onInput={(e) => limitInputLength(e, SET_LIMITS.duration_min)}
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground pointer-events-none">
                min
              </span>
            </div>
            <span className="text-xs text-muted-foreground font-medium">:</span>
            <div className="relative">
              <Input
                type="number"
                value={set.duration_in_seconds != null ? set.duration_in_seconds % 60 : ''}
                onChange={(e) => {
                  const secs =
                    e.target.value !== ''
                      ? Math.min(Math.max(0, parseInt(e.target.value, 10) || 0), 59)
                      : 0;
                  const currentMins = Math.floor((set.duration_in_seconds ?? 0) / 60);
                  const total = currentMins * 60 + secs;
                  onUpdate({
                    duration_in_seconds:
                      currentMins === 0 && secs === 0 && e.target.value === '' ? null : total,
                  });
                }}
                placeholder="00"
                className="h-9 w-20 text-xs pr-7"
                min={0}
                max={59}
                readOnly={readOnly}
                onInput={(e) => limitInputLength(e, SET_LIMITS.duration_sec)}
              />
              <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground pointer-events-none">
                sec
              </span>
            </div>
          </div>
          {hasLastWorkout && lastWorkoutSet?.duration_in_seconds != null && (
            <div className="absolute top-full left-0 right-0 flex justify-center pt-0.5">
              {prevBtn(
                `${t('prev')}: ${Math.floor(lastWorkoutSet.duration_in_seconds / 60)}:${String(lastWorkoutSet.duration_in_seconds % 60).padStart(2, '0')}`,
                () => onUpdate({ duration_in_seconds: lastWorkoutSet.duration_in_seconds }),
              )}
            </div>
          )}
        </div>
      )}

      {/* Distance */}
      {fields.distance && (
        <div className="flex items-center gap-1">
          <div className="relative">
            <Input
              type="number"
              value={set.distance_in_millimeters != null ? set.distance_in_millimeters / 1000 : ''}
              onChange={(e) => {
                const m = parseFloat(e.target.value);
                onUpdate({
                  distance_in_millimeters:
                    e.target.value === '' || Number.isNaN(m) ? null : Math.max(0, m * 1000),
                });
              }}
              placeholder="0"
              className="h-9 w-20 text-xs"
              min={0}
              step={0.001}
              readOnly={readOnly}
              onInput={(e) => limitInputLength(e, SET_LIMITS.distance_m)}
            />
            {hasLastWorkout && lastWorkoutSet?.distance_in_millimeters != null && (
              <div className="absolute top-full left-0 right-0 flex justify-center pt-0.5">
                {prevBtn(`${t('prev')}: ${lastWorkoutSet.distance_in_millimeters / 1000} m`, () =>
                  onUpdate({ distance_in_millimeters: lastWorkoutSet.distance_in_millimeters }),
                )}
              </div>
            )}
          </div>
          <span className="text-xs text-muted-foreground">m</span>
        </div>
      )}

      {/* RPE — shown only when enabled, always last field */}
      {showRpe && (
        <div className="flex items-center gap-1">
          <div className="relative">
            <Input
              type="number"
              value={set.rpe ?? ''}
              onChange={(e) => {
                const n = parseInt(e.target.value, 10);
                onUpdate({
                  rpe:
                    e.target.value === '' || Number.isNaN(n) ? null : Math.min(10, Math.max(1, n)),
                });
              }}
              placeholder="0"
              className="h-9 w-20 text-xs"
              min={1}
              max={10}
              step={1}
              readOnly={readOnly}
              onInput={(e) => limitInputLength(e, SET_LIMITS.rpe)}
            />
            {hasLastWorkout && lastWorkoutSet?.rpe != null && (
              <div className="absolute top-full left-0 right-0 flex justify-center pt-0.5">
                {prevBtn(`${t('prev')}: ${lastWorkoutSet.rpe}`, () =>
                  onUpdate({ rpe: lastWorkoutSet.rpe }),
                )}
              </div>
            )}
          </div>
          <span className="text-xs text-muted-foreground">RPE</span>
        </div>
      )}

      {!readOnly && (
        <div className="flex items-center gap-0.5 h-9 ml-auto">
          <Button
            variant="ghost"
            size="sm"
            onClick={onMoveUp}
            disabled={!onMoveUp}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground disabled:opacity-30"
            aria-label="Move set up"
          >
            <ArrowUp className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onMoveDown}
            disabled={!onMoveDown}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground disabled:opacity-30"
            aria-label="Move set down"
          >
            <ArrowDown className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onDelete}
            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
            aria-label="Delete set"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

interface SetsListProps {
  sets: Set[];
  onUpdateSet: (setIndex: number, updates: Partial<Set>) => void;
  onDeleteSet: (setIndex: number) => void;
  onReorderSets: (oldIndex: number, newIndex: number) => void;
  readOnly?: boolean;
  modality?: ExerciseModality;
  showRpe?: boolean;
  lastWorkoutSets?: Set[] | null;
}

export const SetsList = memo(function SetsList({
  sets,
  onUpdateSet,
  onDeleteSet,
  onReorderSets,
  readOnly,
  modality,
  showRpe,
  lastWorkoutSets,
}: SetsListProps) {
  const t = useTranslations('routines');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = sets.findIndex((s) => s.id === active.id);
      const newIndex = sets.findIndex((s) => s.id === over.id);
      onReorderSets(oldIndex, newIndex);
    }
  };

  if (sets.length === 0) {
    return (
      <div className="text-center py-8 text-sm text-muted-foreground border-2 border-dashed rounded-lg">
        {t('no_sets_added')}
      </div>
    );
  }

  const setCards = (
    <div className="space-y-2">
      {sets.map((set, index) => (
        <SetCard
          key={set.id}
          set={set}
          index={index}
          onUpdate={(updates) => onUpdateSet(index, updates)}
          onDelete={() => onDeleteSet(index)}
          onMoveUp={index > 0 ? () => onReorderSets(index, index - 1) : undefined}
          onMoveDown={index < sets.length - 1 ? () => onReorderSets(index, index + 1) : undefined}
          readOnly={readOnly}
          modality={modality}
          showRpe={showRpe}
          lastWorkoutSet={lastWorkoutSets?.find((s) => s.index === index) ?? null}
          hasLastWorkout={!!lastWorkoutSets && lastWorkoutSets.length > 0}
        />
      ))}
    </div>
  );

  if (readOnly) {
    return setCards;
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={sets.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        {setCards}
      </SortableContext>
    </DndContext>
  );
});
