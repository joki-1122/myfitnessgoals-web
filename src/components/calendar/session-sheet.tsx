'use client';

import { useEffect, useState, type ReactNode } from 'react';
import axios from 'axios';
import { useTranslations, useLocale } from 'next-intl';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { hr as hrDayPickerLocale } from 'react-day-picker/locale';
import { cn } from '@/lib/utils';
import type { CalendarSession } from '@/models/program';
import type { Routine, Set } from '@/models/routine';
import { formatKg, plannedSetGrams } from '@/lib/calendar-utils';
import {
  buildLogDraft,
  draftToWorkoutExercises,
  invalidLogFields,
  parseDurationMinutes,
  type LogExerciseDraft,
} from '@/lib/session-log';

interface SessionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: CalendarSession | null;
  routine: Routine | null;
  routinesLoading: boolean;
  today: string;
  /** Omit to hide the reschedule control (e.g. a read-only past program). */
  onReschedule?: (sessionId: string, newDate: string) => Promise<void>;
  /** Omit to hide "complete" / "catch up" (only the client completes sessions). */
  onComplete?: (
    sessionId: string,
    exercises: ReturnType<typeof draftToWorkoutExercises>,
    durationMinutes: number | null,
  ) => Promise<void>;
  /** Shown under the header, e.g. a "missed" callout in the trainer view. */
  banner?: ReactNode;
  /** Extra actions for the viewer, shown after the built-in ones. */
  actions?: ReactNode;
  estimated1RMByExercise: Map<string, number>;
  trainingMaxByRoutineExercise: Map<string, number>;
  /** Dates (YYYY-MM-DD) that already have a session; the reschedule picker disables them. */
  takenDates?: string[];
  /** Opens straight into completing or rescheduling (e.g. from the Catch up panel). */
  intent?: 'complete' | 'reschedule' | null;
}

const asLocalDate = (iso: string) => new Date(`${iso}T00:00:00`);

const STATUS_CHIP: Record<string, string> = {
  done: 'bg-[var(--teal-subdued)] text-[var(--on-teal)] border-[var(--teal-border)]',
  planned: 'bg-[var(--ocean-subdued)] text-[var(--ocean-press)] border-[var(--ocean-border)]',
  missed: 'bg-[var(--error-bg)] text-[var(--error)] border-[var(--error-border)]',
};

export function SessionSheet({
  open,
  onOpenChange,
  session,
  routine,
  routinesLoading,
  today,
  onReschedule,
  onComplete,
  banner,
  actions,
  takenDates = [],
  intent = null,
  estimated1RMByExercise,
  trainingMaxByRoutineExercise,
}: SessionSheetProps) {
  const t = useTranslations('Calendar');
  const locale = useLocale();
  const dateLocale = locale === 'hr' ? 'hr-HR' : 'en-US';

  const [rescheduleMode, setRescheduleMode] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [rescheduling, setRescheduling] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);

  const [completeMode, setCompleteMode] = useState(false);
  // What the client actually did: the planned sets, editable, plus how long it took.
  const [logDraft, setLogDraft] = useState<LogExerciseDraft[] | null>(null);
  const [durationInput, setDurationInput] = useState('');
  const [showLogErrors, setShowLogErrors] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setRescheduleMode(false);
      setSelectedDate('');
      setRescheduleError(null);
      setCompleteMode(false);
      setCompleteError(null);
      setLogDraft(null);
      setDurationInput('');
      setShowLogErrors(false);
    }
    onOpenChange(nextOpen);
  };

  useEffect(() => {
    if (!completeMode || logDraft || !routine || !session) return;
    setLogDraft(
      buildLogDraft(
        routine,
        (tpl) => trainingMaxByRoutineExercise.get(`${session.routineId}:${tpl}`) ?? null,
        (tpl) => estimated1RMByExercise.get(tpl) ?? null,
        session.loadModifierPercent,
        locale,
      ),
    );
  }, [
    locale,
    completeMode,
    logDraft,
    routine,
    session,
    trainingMaxByRoutineExercise,
    estimated1RMByExercise,
  ]);

  useEffect(() => {
    if (!open || !intent) return;
    if (intent === 'complete') setCompleteMode(true);
    if (intent === 'reschedule') {
      setSelectedDate('');
      setRescheduleError(null);
      setRescheduleMode(true);
    }
  }, [open, intent, session?.id]);

  if (!session) return null;

  const dateObj = new Date(session.scheduledDate + 'T00:00:00');
  const dateLabel = dateObj.toLocaleDateString(dateLocale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  // Only today's or a missed session can be logged; a future one is moved to today first.
  const isFuture = session.status === 'planned' && session.scheduledDate > today;
  const canComplete =
    !!onComplete && (session.status === 'missed' || (session.status === 'planned' && !isFuture));
  const canMoveToToday = !!onComplete && !!onReschedule && isFuture && !takenDates.includes(today);

  const handleRescheduleClick = () => {
    // Nothing is picked until the client chooses a free day.
    setSelectedDate('');
    setRescheduleError(null);
    setRescheduleMode(true);
  };

  const handleRescheduleSubmit = async () => {
    if (!selectedDate || !onReschedule) return;
    setRescheduling(true);
    setRescheduleError(null);
    try {
      await onReschedule(session.id, selectedDate);
      setRescheduleMode(false);
    } catch (err) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      setRescheduleError(status === 409 ? t('rescheduleDateConflict') : t('rescheduleError'));
    } finally {
      setRescheduling(false);
    }
  };

  const handleCompleteSubmit = async () => {
    setCompleting(true);
    setCompleteError(null);
    try {
      if (!onComplete || !logDraft) return;
      const minutes = parseDurationMinutes(durationInput);
      if (invalidLogFields(logDraft).length > 0 || Number.isNaN(minutes)) {
        setShowLogErrors(true);
        return;
      }
      await onComplete(session.id, draftToWorkoutExercises(logDraft), minutes);
      setCompleteMode(false);
      setLogDraft(null);
      setDurationInput('');
    } catch (err) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      setCompleteError(status === 400 ? t('completeRoutineMismatch') : t('completeError'));
    } finally {
      setCompleting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader className="pb-4 border-b border-border">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--teal)] mb-1">
            {dateLabel}
          </div>
          <SheetTitle className="font-serif font-normal text-2xl leading-snug">
            {session.routineTitle || t('session')}
          </SheetTitle>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold capitalize',
                STATUS_CHIP[session.status],
              )}
            >
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full flex-none',
                  session.status === 'done' && 'bg-[var(--teal)]',
                  session.status === 'planned' && 'bg-[var(--ocean)]',
                  session.status === 'missed' && 'bg-[var(--error)]',
                )}
                aria-hidden
              />
              {t(`status.${session.status}`)}
            </span>
          </div>
        </SheetHeader>
        <div className="px-4 pb-6">
          {banner && <div className="mt-3">{banner}</div>}

          {session.isDeload && (
            <div className="mt-3 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center gap-2">
              <span className="text-amber-600 dark:text-amber-400 text-xs font-semibold uppercase tracking-wide">
                {t('deloadWeek')}
              </span>
              {session.loadModifierPercent != null && session.loadModifierPercent !== 0 && (
                <span className="text-amber-500 dark:text-amber-500 text-xs tabular-nums">
                  {session.loadModifierPercent > 0 ? '+' : ''}
                  {session.loadModifierPercent}%
                </span>
              )}
            </div>
          )}

          {session.notes && (
            <div className="mt-3 px-3 py-2.5 rounded-lg bg-muted/50 border border-border text-sm text-muted-foreground italic">
              {session.notes}
            </div>
          )}

          <div className={completeMode ? undefined : 'pt-4'}>
            {completeMode ? null : routinesLoading ? (
              <ExerciseSkeleton />
            ) : !routine ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                {t('routineNotFound')}
              </p>
            ) : routine.exercises.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">{t('noExercises')}</p>
            ) : (
              <div className="divide-y divide-border">
                {routine.exercises.map((exercise) => (
                  <div key={exercise.id} className="py-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <p className="text-sm font-semibold">{exercise.title}</p>
                        {exercise.exercise_template?.primary_muscle_groups?.length ? (
                          <p className="text-xs text-muted-foreground capitalize">
                            {exercise.exercise_template.primary_muscle_groups.join(', ')}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    {(() => {
                      const tm =
                        trainingMaxByRoutineExercise.get(
                          `${session.routineId}:${exercise.exercise_template_id}`,
                        ) ?? null;
                      const e1rm =
                        estimated1RMByExercise.get(exercise.exercise_template_id) ?? null;
                      const missing1RM =
                        tm == null &&
                        e1rm == null &&
                        (exercise.sets ?? []).some(
                          (st) => st.prescription_target_type === 'percent_1rm',
                        );
                      return missing1RM ? (
                        <p className="mb-2 text-xs text-muted-foreground">{t('no1RMYet')}</p>
                      ) : null;
                    })()}
                    <div className="space-y-1.5">
                      {(exercise.sets ?? []).map((set, idx) => (
                        <SetRow
                          key={set.id}
                          set={set}
                          index={idx + 1}
                          t={t}
                          locale={locale}
                          trainingMaxGrams={
                            trainingMaxByRoutineExercise.get(
                              `${session.routineId}:${exercise.exercise_template_id}`,
                            ) ?? null
                          }
                          estimated1RMGrams={
                            estimated1RMByExercise.get(exercise.exercise_template_id) ?? null
                          }
                          loadModifierPercent={session.loadModifierPercent}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* A missed session is still planned on the server, so it can be moved too. */}
          {session.status !== 'done' && onReschedule && !completeMode && (
            <div className="mt-6 pt-4 border-t border-border">
              {rescheduleMode ? (
                <div className="space-y-3">
                  <p id="reschedule-label" className="text-sm font-medium">
                    {t('reschedulePickDate')}
                  </p>
                  <div
                    role="group"
                    aria-labelledby="reschedule-label"
                    className="rounded-lg border border-border w-fit"
                  >
                    <Calendar
                      mode="single"
                      locale={locale === 'hr' ? hrDayPickerLocale : undefined}
                      // A missed session can't move into the past: open on today's month.
                      defaultMonth={asLocalDate(
                        session.scheduledDate < today ? today : session.scheduledDate,
                      )}
                      selected={selectedDate ? asLocalDate(selectedDate) : undefined}
                      onSelect={(date) => {
                        setSelectedDate(date ? format(date, 'yyyy-MM-dd') : '');
                        setRescheduleError(null);
                      }}
                      disabled={[
                        { before: asLocalDate(today) },
                        ...takenDates.filter((d) => d !== session.scheduledDate).map(asLocalDate),
                      ]}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">{t('rescheduleTakenHint')}</p>
                  {rescheduleError && <p className="text-xs text-destructive">{rescheduleError}</p>}
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={handleRescheduleSubmit}
                      disabled={!selectedDate || rescheduling}
                    >
                      {rescheduling ? t('rescheduleConfirming') : t('rescheduleConfirm')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setRescheduleMode(false);
                        setRescheduleError(null);
                      }}
                      disabled={rescheduling}
                    >
                      {t('rescheduleCancel')}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button variant="outline" size="sm" onClick={handleRescheduleClick}>
                  {t('reschedule')}
                </Button>
              )}
            </div>
          )}

          {canComplete && (
            <div className="mt-4 pt-4 border-t border-border">
              {completeMode ? (
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium">{t('logTitle')}</p>
                    <p className="text-xs text-muted-foreground">{t('logHint')}</p>
                  </div>
                  {logDraft ? (
                    <LogForm
                      draft={logDraft}
                      onChange={setLogDraft}
                      invalid={showLogErrors ? invalidLogFields(logDraft) : []}
                      t={t}
                    />
                  ) : (
                    <ExerciseSkeleton />
                  )}
                  <div className="space-y-1.5">
                    <label htmlFor="log-duration" className="text-sm font-medium">
                      {t('logDuration')}
                    </label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="log-duration"
                        inputMode="numeric"
                        placeholder="60"
                        value={durationInput}
                        onChange={(e) => setDurationInput(e.target.value)}
                        aria-invalid={
                          showLogErrors && Number.isNaN(parseDurationMinutes(durationInput))
                        }
                        aria-describedby="log-duration-hint"
                        className="w-24 h-9 text-right tabular-nums"
                      />
                      <span className="text-sm text-muted-foreground">{t('logMinutes')}</span>
                    </div>
                    <p id="log-duration-hint" className="text-xs text-muted-foreground">
                      {showLogErrors && Number.isNaN(parseDurationMinutes(durationInput))
                        ? t('logDurationInvalid')
                        : t('logDurationHint')}
                    </p>
                  </div>
                  {showLogErrors && logDraft && invalidLogFields(logDraft).length > 0 && (
                    <p className="text-xs text-destructive">{t('logInvalid')}</p>
                  )}
                  {completeError && <p className="text-xs text-destructive">{completeError}</p>}
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={handleCompleteSubmit}
                      disabled={completing || !logDraft}
                    >
                      {completing ? t('completingSession') : t('completeConfirm')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setCompleteMode(false);
                        setCompleteError(null);
                        setLogDraft(null);
                        setDurationInput('');
                        setShowLogErrors(false);
                      }}
                      disabled={completing}
                    >
                      {t('completeCancel')}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button size="sm" onClick={() => setCompleteMode(true)}>
                  {session.status === 'missed' ? t('catchUp') : t('completeSession')}
                </Button>
              )}
            </div>
          )}

          {canMoveToToday && (
            <div className="mt-4 pt-4 border-t border-border space-y-2">
              <p className="text-xs text-muted-foreground">{t('futureCompleteHint')}</p>
              <Button
                size="sm"
                variant="outline"
                disabled={rescheduling}
                onClick={async () => {
                  setRescheduling(true);
                  try {
                    await onReschedule?.(session.id, today);
                  } catch {
                    setRescheduleError(t('rescheduleError'));
                  } finally {
                    setRescheduling(false);
                  }
                }}
              >
                {t('moveToToday')}
              </Button>
            </div>
          )}

          {actions && (
            <div className="mt-4 pt-4 border-t border-border flex flex-wrap gap-2">{actions}</div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function SetRow({
  set,
  index,
  t,
  locale,
  trainingMaxGrams,
  estimated1RMGrams,
  loadModifierPercent,
}: {
  set: Set;
  index: number;
  t: ReturnType<typeof useTranslations>;
  locale: string;
  trainingMaxGrams: number | null;
  estimated1RMGrams: number | null;
  loadModifierPercent: number | null;
}) {
  const hasModifier = loadModifierPercent != null && loadModifierPercent !== 0;
  const isPercent1RM =
    set.prescription_target_type === 'percent_1rm' && set.prescribed_percent_1rm != null;
  // The same weight the client logs when completing from the calendar.
  const grams = plannedSetGrams(set, trainingMaxGrams, estimated1RMGrams, loadModifierPercent);
  const kg = grams != null ? `${formatKg(grams, locale)} ${t('set.kg')}` : null;
  const weightTone = hasModifier ? 'text-amber-600 dark:text-amber-400' : 'text-primary';

  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-muted/50 text-sm">
      <span className="text-xs text-muted-foreground font-medium w-6">{index}</span>
      <span className="flex-1 text-xs text-muted-foreground">
        {set.prescribed_min_reps != null && set.prescribed_max_reps != null
          ? `${set.prescribed_min_reps}–${set.prescribed_max_reps} ${t('set.reps')}`
          : set.reps != null
            ? `${set.reps} ${t('set.reps')}`
            : set.duration_in_seconds != null
              ? t('set.duration', { seconds: set.duration_in_seconds })
              : null}
      </span>

      {isPercent1RM ? (
        <div className="flex flex-col items-end">
          <span className={cn('font-mono text-sm font-medium tabular-nums', weightTone)}>
            {kg ?? t('percentOf1RM', { pct: set.prescribed_percent_1rm ?? 0 })}
          </span>
          {kg && (
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {t('percentOf1RM', { pct: set.prescribed_percent_1rm ?? 0 })}
            </span>
          )}
        </div>
      ) : kg ? (
        <span
          className={cn(
            'font-mono text-sm font-medium tabular-nums',
            set.prescription_target_type ? weightTone : 'text-muted-foreground',
          )}
        >
          {kg}
        </span>
      ) : null}
    </div>
  );
}

function ExerciseSkeleton() {
  return (
    <div className="space-y-4 pt-2">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20" />
          <div className="space-y-1.5">
            {Array.from({ length: 3 }).map((_, j) => (
              <Skeleton key={j} className="h-9 w-full rounded-lg" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function LogForm({
  draft,
  onChange,
  invalid,
  t,
}: {
  draft: LogExerciseDraft[];
  onChange: (next: LogExerciseDraft[]) => void;
  invalid: string[];
  t: ReturnType<typeof useTranslations>;
}) {
  const setField = (ei: number, si: number, field: 'reps' | 'kg' | 'seconds', value: string) =>
    onChange(
      draft.map((ex, i) =>
        i !== ei
          ? ex
          : { ...ex, sets: ex.sets.map((s, j) => (j !== si ? s : { ...s, [field]: value })) },
      ),
    );

  const field = (
    ei: number,
    si: number,
    name: 'reps' | 'kg' | 'seconds',
    value: string,
    unit: string,
    label: string,
  ) => (
    <span className="inline-flex items-center gap-1">
      <Input
        inputMode="decimal"
        value={value}
        onChange={(e) => setField(ei, si, name, e.target.value)}
        aria-label={label}
        aria-invalid={invalid.includes(`${ei}.${si}.${name}`)}
        className="w-16 h-8 px-2 text-right text-sm tabular-nums aria-invalid:border-destructive"
      />
      <span className="text-xs text-muted-foreground w-10">{unit}</span>
    </span>
  );

  return (
    <div className="divide-y divide-border">
      {draft.map((ex, ei) => (
        <div key={`${ex.exerciseTemplateId}-${ei}`} className="py-3 space-y-1.5">
          <p className="text-sm font-semibold">{ex.title}</p>
          {ex.sets.map((s, si) => {
            const which = { exercise: ex.title, set: si + 1 };
            return (
              <div key={si} className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-1.5">
                <span className="w-6 text-xs font-medium text-muted-foreground">{si + 1}</span>
                <span className="flex flex-1 flex-wrap items-center justify-end gap-x-3 gap-y-1">
                  {s.isTimed
                    ? field(ei, si, 'seconds', s.seconds, 's', t('logSecondsFor', which))
                    : field(ei, si, 'reps', s.reps, t('set.reps'), t('logRepsFor', which))}
                  {s.hasWeight && field(ei, si, 'kg', s.kg, t('set.kg'), t('logKgFor', which))}
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
