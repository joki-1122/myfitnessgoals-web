'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Copy, Loader2, Minus, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { getLastClientWorkoutForRoutine, updateRoutine, updateTrainingMaxes } from '@/lib/services';
import { getToastErrorMessage } from '@/lib/errorHandler';
import {
  KG_STEP,
  buildRoutineUpdate,
  buildTrainingMaxUpdates,
  bumpKg,
  copyLastSession,
  countChanges,
  gramsToKgString,
  initialDraft,
  invalidFields,
  lastSetsFor,
  parseKg,
  sortedExercises,
  sortedSets,
  tmKey,
  type ExerciseDraft,
  type LastSet,
  type RoutineDraft,
  type SetDraft,
} from '@/lib/targets';
import { formatKg, roundToLoadableGrams } from '@/lib/calendar-utils';
import { cn } from '@/lib/utils';
import type { CalendarSession, TrainingMax } from '@/models/program';
import type { Exercise, Routine, UpdateRoutine, Workout } from '@/models/routine';

interface TargetsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: string;
  clientFirstName: string;
  programTitle: string;
  assignmentId: string;
  /** The program's routines (the client's copies), in program order. */
  routines: Routine[];
  trainingMaxes: TrainingMax[];
  /** The assignment's sessions, for the "applies from" date. */
  sessions: CalendarSession[];
  today: string;
  /** Routine tab to open on. */
  initialRoutineId?: string | null;
  locale: string;
  onSaved: () => void;
  /** The client hasn't picked a start date yet: targets apply from their first session. */
  pending?: boolean;
}

type LastState = Workout | null | 'loading';

export function TargetsSheet({
  pending = false,
  open,
  onOpenChange,
  clientId,
  clientFirstName,
  programTitle,
  assignmentId,
  routines,
  trainingMaxes,
  sessions,
  today,
  initialRoutineId,
  locale,
  onSaved,
}: TargetsSheetProps) {
  const t = useTranslations('Targets');
  const dateLocale = locale === 'hr' ? 'hr-HR' : 'en-US';

  const tmMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const tm of trainingMaxes)
      m.set(tmKey(tm.routine_id, tm.exercise_template_id), tm.load_in_grams);
    return m;
  }, [trainingMaxes]);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, RoutineDraft>>({});
  const [lastByRoutine, setLastByRoutine] = useState<Record<string, LastState>>({});
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  // Fresh drafts every time the sheet opens, from what is saved now.
  useEffect(() => {
    if (!open) return;
    const next: Record<string, RoutineDraft> = {};
    for (const r of routines) next[r.id] = initialDraft(r, tmMap);
    setDrafts(next);
    setLastByRoutine({});
    setShowErrors(false);
    setActiveId(
      initialRoutineId && routines.some((r) => r.id === initialRoutineId)
        ? initialRoutineId
        : (routines[0]?.id ?? null),
    );
  }, [open, routines, tmMap, initialRoutineId]);

  const active = routines.find((r) => r.id === activeId) ?? null;
  const editable = !!active && active.user_id === clientId;

  // Last performance of the open routine, fetched once per routine.
  useEffect(() => {
    if (!open || !active || lastByRoutine[active.id] !== undefined) return;
    const id = active.id;
    setLastByRoutine((prev) => ({ ...prev, [id]: 'loading' }));
    getLastClientWorkoutForRoutine(clientId, id, locale)
      .then((res) => setLastByRoutine((prev) => ({ ...prev, [id]: res.data ?? null })))
      .catch(() => setLastByRoutine((prev) => ({ ...prev, [id]: null })));
  }, [open, active, lastByRoutine, clientId, locale]);

  const last = active ? lastByRoutine[active.id] : undefined;
  const lastWorkout = last && last !== 'loading' ? last : null;
  const draft = active ? drafts[active.id] : undefined;

  const changeCount = useMemo(
    () =>
      routines.reduce((n, r) => (drafts[r.id] ? n + countChanges(r, drafts[r.id], tmMap) : n), 0),
    [routines, drafts, tmMap],
  );
  const errors = useMemo(() => (draft ? invalidFields(draft) : {}), [draft]);
  const anyErrors = useMemo(
    () => routines.some((r) => drafts[r.id] && Object.keys(invalidFields(drafts[r.id])).length),
    [routines, drafts],
  );

  const updateExercise = useCallback(
    (exerciseId: string, fn: (d: ExerciseDraft) => ExerciseDraft) => {
      if (!activeId) return;
      setDrafts((prev) => {
        const rd = prev[activeId];
        if (!rd?.[exerciseId]) return prev;
        return { ...prev, [activeId]: { ...rd, [exerciseId]: fn(rd[exerciseId]) } };
      });
    },
    [activeId],
  );

  const fillFromLast = () => {
    if (!active || !draft || !lastWorkout) return;
    setDrafts((prev) => ({ ...prev, [active.id]: copyLastSession(active, draft, lastWorkout) }));
    toast.success(
      t('copied', {
        date: new Date(lastWorkout.start_time).toLocaleDateString(dateLocale, {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }),
      }),
    );
  };

  const nextSessionDate = useMemo(() => {
    if (!active) return null;
    return (
      sessions.find(
        (s) => s.routineId === active.id && s.status === 'planned' && s.scheduledDate >= today,
      )?.scheduledDate ?? null
    );
  }, [sessions, active, today]);

  const requestClose = (next: boolean) => {
    if (!next && changeCount > 0 && !saving) {
      setConfirmDiscard(true);
      return;
    }
    onOpenChange(next);
  };

  const save = async () => {
    if (anyErrors) {
      setShowErrors(true);
      toast.error(t('invalid'));
      return;
    }
    setSaving(true);
    let savedAny = false;
    try {
      const maxes = routines.flatMap((r) =>
        drafts[r.id] ? buildTrainingMaxUpdates(r, drafts[r.id], tmMap) : [],
      );
      for (const r of routines) {
        const body = drafts[r.id] ? buildRoutineUpdate(r, drafts[r.id]) : null;
        // Ids on every exercise and set: the API keeps what it is sent and deletes the rest.
        if (body) {
          await updateRoutine(r.id, body as unknown as UpdateRoutine, locale);
          savedAny = true;
        }
      }
      if (maxes.length > 0) await updateTrainingMaxes(assignmentId, maxes, locale);
      toast.success(t('saved', { name: clientFirstName }));
      onSaved();
      onOpenChange(false);
    } catch (error) {
      toast.error(getToastErrorMessage(error));
      // Part of it saved: reload, so the sheet shows what is stored rather than a stale draft.
      if (savedAny) onSaved();
    } finally {
      setSaving(false);
    }
  };

  const fmtDate = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString(dateLocale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });

  return (
    <>
      <Sheet open={open} onOpenChange={requestClose}>
        <SheetContent className="w-full sm:max-w-2xl p-0 gap-0 flex flex-col">
          {/* header */}
          <div className="px-6 pt-6 pb-4 border-b border-border space-y-4">
            <div className="flex items-start gap-3 pr-8">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--teal)] truncate">
                  {t('eyebrow', { name: clientFirstName, program: programTitle })}
                </p>
                <SheetTitle className="text-2xl font-light tracking-tight mt-1">
                  {t('title')}
                </SheetTitle>
                <SheetDescription className="sr-only">{t('description')}</SheetDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full shrink-0"
                onClick={fillFromLast}
                disabled={!editable || !lastWorkout}
                title={!lastWorkout && last !== 'loading' ? t('copy_last_none') : undefined}
              >
                <Copy className="size-3.5" />
                {t('copy_last')}
              </Button>
            </div>

            {routines.length > 1 && (
              <div
                role="tablist"
                aria-label={t('routines')}
                className="flex gap-1.5 overflow-x-auto -mx-1 px-1"
              >
                {routines.map((r) => {
                  const n = drafts[r.id] ? countChanges(r, drafts[r.id], tmMap) : 0;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      role="tab"
                      aria-selected={r.id === activeId}
                      onClick={() => setActiveId(r.id)}
                      className={cn(
                        'shrink-0 inline-flex items-center gap-1.5 rounded-full border px-4 h-9 text-sm transition-colors',
                        r.id === activeId
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'border-border hover:bg-muted',
                      )}
                    >
                      {r.title}
                      {n > 0 && (
                        <span
                          className={cn(
                            'size-1.5 rounded-full',
                            r.id === activeId ? 'bg-primary-foreground' : 'bg-[var(--teal)]',
                          )}
                          aria-label={t('changes', { count: n })}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {active && (
              <p className="rounded-lg bg-[var(--teal)]/10 px-3 py-2.5 text-sm text-foreground/80">
                {!editable
                  ? t('not_copy', { name: clientFirstName })
                  : nextSessionDate
                    ? t('scope', {
                        routine: active.title,
                        name: clientFirstName,
                        date: fmtDate(nextSessionDate),
                      })
                    : pending
                      ? t('scope_pending', { routine: active.title })
                      : t('scope_none', { routine: active.title })}
              </p>
            )}
          </div>

          {/* body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {!active ? (
              <p className="text-sm text-muted-foreground py-10 text-center">{t('no_routines')}</p>
            ) : (
              sortedExercises(active).map((ex) => {
                const d = draft?.[ex.id];
                if (!d) return null;
                return (
                  <ExerciseCard
                    key={ex.id}
                    exercise={ex}
                    draft={d}
                    lastSets={lastSetsFor(ex, lastWorkout)}
                    lastLoading={last === 'loading'}
                    disabled={!editable || saving}
                    errors={showErrors ? (errors[ex.id] ?? []) : []}
                    onChange={(fn) => updateExercise(ex.id, fn)}
                  />
                );
              })
            )}
          </div>

          {/* footer */}
          <div className="border-t border-border px-6 py-4 flex flex-wrap items-center gap-3 bg-background">
            <p className="flex-1 min-w-[200px] text-sm text-muted-foreground">
              <span className="text-foreground tabular-nums">
                {t('changes', { count: changeCount })}
              </span>
              {changeCount > 0 && <> · {t('notify', { name: clientFirstName })}</>}
            </p>
            <Button
              variant="ghost"
              className="rounded-full"
              onClick={() => requestClose(false)}
              disabled={saving}
            >
              {changeCount > 0 ? t('discard') : t('close')}
            </Button>
            <Button className="rounded-full" onClick={save} disabled={saving || changeCount === 0}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {t('save')}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('discard_title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('discard_desc', { count: changeCount })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">{t('keep_editing')}</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full"
              onClick={() => {
                setConfirmDiscard(false);
                onOpenChange(false);
              }}
            >
              {t('discard')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ── one exercise ─────────────────────────────────────────────────────────────

function allSame(sets: SetDraft[]) {
  return sets.every((s) => s.kg === sets[0].kg && s.reps === sets[0].reps && s.rpe === sets[0].rpe);
}

function ExerciseCard({
  exercise,
  draft,
  lastSets,
  lastLoading,
  disabled,
  errors,
  onChange,
}: {
  exercise: Exercise;
  draft: ExerciseDraft;
  lastSets: LastSet[];
  lastLoading: boolean;
  disabled: boolean;
  errors: string[];
  onChange: (fn: (d: ExerciseDraft) => ExerciseDraft) => void;
}) {
  const t = useTranslations('Targets');
  const sets = sortedSets(exercise);
  const name =
    exercise.exercise_template?.name || exercise.exerciseTemplate?.name || exercise.title;
  const multi = draft.sets.length > 1;
  const [same, setSame] = useState(() => multi && allSame(draft.sets));
  // "Copy last session" can make the sets differ; show every row then, or the difference
  // would be hidden behind the single "All" row.
  const sameNow = allSame(draft.sets);
  useEffect(() => {
    if (!sameNow) setSame(false);
  }, [sameNow]);

  const reps = sets.map((s) =>
    s.prescribed_min_reps != null && s.prescribed_max_reps != null
      ? `${s.prescribed_min_reps}–${s.prescribed_max_reps}`
      : s.reps != null
        ? String(s.reps)
        : null,
  );
  const repsSummary = reps[0] && reps.every((r) => r === reps[0]) ? reps[0] : null;
  const pcts = [
    ...new Set(sets.map((s) => s.prescribed_percent_1rm).filter((p): p is number => p != null)),
  ];
  const summary = [
    repsSummary
      ? t('sets_reps', { sets: sets.length, reps: repsSummary })
      : t('sets_only', { sets: sets.length }),
    pcts.length === 1 ? t('at_pct', { pct: pcts[0] }) : null,
  ]
    .filter(Boolean)
    .join(' ');

  const setField = (i: number | 'all', field: 'kg' | 'reps' | 'rpe', value: string) =>
    onChange((d) => ({
      ...d,
      sets: d.sets.map((s, idx) => (i === 'all' || idx === i ? { ...s, [field]: value } : s)),
    }));

  const toggleSame = (on: boolean) => {
    setSame(on);
    if (on) onChange((d) => ({ ...d, sets: d.sets.map((s) => ({ ...d.sets[0], id: s.id })) }));
  };

  const showWeight = draft.kind === 'per_set' && draft.sets.some((s) => s.kg !== '');
  const showReps = draft.sets.some((s) => s.reps !== '');
  const showRpe = draft.sets.some((s) => s.rpe !== '');

  return (
    <section className="rounded-lg border border-border bg-card" aria-label={name}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 pt-3.5 pb-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-[15px] font-medium truncate">{name}</h3>
          <p className="text-xs text-muted-foreground tabular-nums">{summary}</p>
        </div>
        {draft.kind === 'training_max' && (
          <span className="rounded-full bg-primary/10 text-primary px-2.5 py-1 text-[11px] font-semibold">
            {t('pct_badge')}
          </span>
        )}
        {draft.kind === 'per_set' && multi && (
          <div className="flex items-center gap-2">
            <Switch
              id={`same-${exercise.id}`}
              checked={same}
              onCheckedChange={toggleSame}
              disabled={disabled}
            />
            <Label htmlFor={`same-${exercise.id}`} className="text-xs font-normal">
              {t('same_for_all')}
            </Label>
          </div>
        )}
      </div>

      {draft.kind === 'none' ? (
        <p className="px-4 pb-4 text-xs text-muted-foreground">{t('nothing_to_set')}</p>
      ) : draft.kind === 'training_max' || draft.kind === 'working_weight' ? (
        <div className="px-4 pb-4 space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-sm w-32">
              {draft.kind === 'training_max' ? t('tm_label') : t('working_label')}
            </span>
            <KgStepper
              value={draft.maxKg}
              onChange={(v) => onChange((d) => ({ ...d, maxKg: v }))}
              label={draft.kind === 'training_max' ? t('tm_label') : t('working_label')}
              disabled={disabled}
              invalid={errors.includes('max')}
            />
            {draft.kind === 'working_weight' && (
              <LastCell
                last={topLast(lastSets)}
                targetKg={draft.maxKg}
                loading={lastLoading}
                showTarget
              />
            )}
          </div>
          {draft.kind === 'training_max' ? (
            <TmPreview pcts={pcts} maxKg={draft.maxKg} />
          ) : (
            <p className="text-xs text-muted-foreground">{t('working_hint')}</p>
          )}
          {draft.kind === 'working_weight' && (showReps || showRpe) && (
            <SetTable
              draft={draft}
              same={false}
              showWeight={false}
              showReps={showReps}
              showRpe={showRpe}
              lastSets={lastSets}
              lastLoading={lastLoading}
              disabled={disabled}
              errors={errors}
              setField={setField}
            />
          )}
        </div>
      ) : (
        <div className="px-4 pb-4">
          <SetTable
            draft={draft}
            same={same}
            showWeight={showWeight}
            showReps={showReps}
            showRpe={showRpe}
            lastSets={lastSets}
            lastLoading={lastLoading}
            disabled={disabled}
            errors={errors}
            setField={setField}
          />
        </div>
      )}
    </section>
  );
}

function topLast(lastSets: LastSet[]): LastSet | null {
  return lastSets.reduce<LastSet | null>(
    (best, s) => (s.grams != null && (best?.grams == null || s.grams > best.grams) ? s : best),
    null,
  );
}

function SetTable({
  draft,
  same,
  showWeight,
  showReps,
  showRpe,
  lastSets,
  lastLoading,
  disabled,
  errors,
  setField,
}: {
  draft: ExerciseDraft;
  same: boolean;
  showWeight: boolean;
  showReps: boolean;
  showRpe: boolean;
  lastSets: LastSet[];
  lastLoading: boolean;
  disabled: boolean;
  errors: string[];
  setField: (i: number | 'all', field: 'kg' | 'reps' | 'rpe', value: string) => void;
}) {
  const t = useTranslations('Targets');
  const rows: { key: string; label: string; index: number | 'all'; set: SetDraft }[] = same
    ? [{ key: 'all', label: t('all'), index: 'all', set: draft.sets[0] }]
    : draft.sets.map((s, i) => ({ key: s.id, label: String(i + 1), index: i, set: s }));

  const bad = (i: number | 'all', f: string) =>
    i === 'all'
      ? draft.sets.some((_, idx) => errors.includes(`${idx}.${f}`))
      : errors.includes(`${i}.${f}`);

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-[11px] uppercase tracking-wide text-muted-foreground">
          <th className="text-left font-medium pb-1.5 w-10">{t('col_set')}</th>
          {showWeight && <th className="text-left font-medium pb-1.5">{t('col_weight')}</th>}
          {showReps && <th className="text-left font-medium pb-1.5">{t('col_reps')}</th>}
          {showRpe && <th className="text-left font-medium pb-1.5">{t('col_rpe')}</th>}
          <th className="text-right font-medium pb-1.5">{t('col_last')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const n = row.index === 'all' ? t('all') : row.label;
          const lastFor =
            row.index === 'all' ? topLast(lastSets) : (lastSets[row.index as number] ?? null);
          return (
            <tr key={row.key} className="border-t border-border/60">
              <td className="py-2 text-xs text-muted-foreground font-medium tabular-nums">
                {row.label}
              </td>
              {showWeight && (
                <td className="py-2">
                  {row.set.kg !== '' || row.index === 'all' ? (
                    <KgStepper
                      value={row.set.kg}
                      onChange={(v) => setField(row.index, 'kg', v)}
                      label={t('weight_for_set', { set: n })}
                      disabled={disabled}
                      invalid={bad(row.index, 'kg')}
                    />
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
              )}
              {showReps && (
                <td className="py-2">
                  <NumberInput
                    value={row.set.reps}
                    onChange={(v) => setField(row.index, 'reps', v)}
                    label={t('reps_for_set', { set: n })}
                    disabled={disabled}
                    invalid={bad(row.index, 'reps')}
                  />
                </td>
              )}
              {showRpe && (
                <td className="py-2">
                  <NumberInput
                    value={row.set.rpe}
                    onChange={(v) => setField(row.index, 'rpe', v)}
                    label={t('rpe_for_set', { set: n })}
                    disabled={disabled}
                    invalid={bad(row.index, 'rpe')}
                  />
                </td>
              )}
              <td className="py-2 text-right">
                <LastCell
                  last={lastFor}
                  targetKg={showWeight ? row.set.kg : ''}
                  loading={lastLoading}
                  showTarget={showWeight}
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function LastCell({
  last,
  targetKg,
  loading,
  showTarget,
}: {
  last: LastSet | null;
  targetKg: string;
  loading: boolean;
  showTarget: boolean;
}) {
  const t = useTranslations('Targets');
  const locale = useLocale();
  if (loading) return <Skeleton className="h-4 w-20 inline-block align-middle" />;
  if (!last || (last.grams == null && last.reps == null))
    return <span className="text-xs text-muted-foreground">—</span>;

  const target = showTarget ? parseKg(targetKg) : null;
  const delta =
    target != null && !Number.isNaN(target) && last.grams != null ? target - last.grams : null;

  return (
    <span className="inline-flex items-baseline gap-2 font-mono text-xs tabular-nums">
      <span className="text-muted-foreground">
        {last.grams != null
          ? t('last_value', { kg: formatKg(last.grams, locale), reps: last.reps ?? '—' })
          : t('last_reps', { reps: last.reps ?? '—' })}
      </span>
      {delta != null && (
        <span
          className={cn(
            'font-medium',
            delta > 0
              ? 'text-[var(--teal)]'
              : delta < 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-muted-foreground',
          )}
        >
          {delta === 0 ? '=' : `${delta > 0 ? '+' : '−'}${formatKg(Math.abs(delta), locale)}`}
        </span>
      )}
    </span>
  );
}

function TmPreview({ pcts, maxKg }: { pcts: number[]; maxKg: string }) {
  const t = useTranslations('Targets');
  const locale = useLocale();
  const grams = parseKg(maxKg);
  if (grams == null || Number.isNaN(grams) || grams === 0) {
    return <p className="text-xs text-muted-foreground">{t('tm_empty')}</p>;
  }
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{t('tm_hint')}</p>
      <p className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs tabular-nums">
        {[...pcts]
          .sort((a, b) => a - b)
          .map((p) => (
            <span key={p}>
              {t('tm_preview', {
                pct: p,
                kg: formatKg(roundToLoadableGrams((p / 100) * grams), locale),
              })}
            </span>
          ))}
      </p>
    </div>
  );
}

function KgStepper({
  value,
  onChange,
  label,
  disabled,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  disabled: boolean;
  invalid: boolean;
}) {
  const t = useTranslations('Targets');
  return (
    <div className="inline-flex items-center gap-1">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-9 rounded-full"
        onClick={() => onChange(bumpKg(value, -KG_STEP))}
        disabled={disabled}
        aria-label={`${label}: ${t('decrease')}`}
      >
        <Minus className="size-3.5" />
      </Button>
      <div className="relative">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          inputMode="decimal"
          aria-label={label}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          className={cn(
            'h-9 w-[5.5rem] pr-8 text-right font-mono tabular-nums',
            invalid && 'border-destructive focus-visible:ring-destructive/30',
          )}
        />
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
          kg
        </span>
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-9 rounded-full"
        onClick={() => onChange(bumpKg(value, KG_STEP))}
        disabled={disabled}
        aria-label={`${label}: ${t('increase')}`}
      >
        <Plus className="size-3.5" />
      </Button>
    </div>
  );
}

function NumberInput({
  value,
  onChange,
  label,
  disabled,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  disabled: boolean;
  invalid: boolean;
}) {
  return (
    <Input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      inputMode="numeric"
      aria-label={label}
      aria-invalid={invalid || undefined}
      disabled={disabled}
      className={cn(
        'h-9 w-16 text-right font-mono tabular-nums',
        invalid && 'border-destructive focus-visible:ring-destructive/30',
      )}
    />
  );
}
