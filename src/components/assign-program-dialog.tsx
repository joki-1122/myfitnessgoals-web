'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Loader2,
  Search,
  CheckCircle2,
  CalendarIcon,
  User,
  Dumbbell,
  TriangleAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import Image from 'next/image';
import { format } from 'date-fns';
import { datePattern } from '@/lib/date-utils';
import { hr as hrLocale } from 'date-fns/locale';
import { hr as hrDayPickerLocale } from 'react-day-picker/locale';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import {
  getPrograms,
  getProgram,
  getRoutine,
  assignProgram,
  scheduleAssignment,
  updateTrainingMaxes,
  getClientProgramAssignments,
  cancelProgramAssignment,
} from '@/lib/services';
import {
  suggestStartDate,
  planSessionDates,
  firstWeek,
  mapCopiedRoutineIds,
} from '@/lib/program-start';
import { getToastErrorMessage } from '@/lib/errorHandler';
import { ClientPicker, getInitials, type PickedClient } from '@/components/client-picker';
import { ExerciseTemplateInfoModal } from '@/components/exercise/exercise-template-info-modal';
import type { Program, ProgramAssignment } from '@/models/program';
import type { Exercise } from '@/models/routine';
import type { ExerciseTemplate } from '@/models/exercise';

// ─── types ───────────────────────────────────────────────────────────────────

type Step = 'program' | 'configure' | 'submitting' | 'done';

interface WeightedExercise {
  exercise_template_id: string;
  /** Composite key (routineId:exerciseTemplateId) — weight is scoped per routine, so the same
   *  exercise in two different routines gets independent values. */
  weightKey: string;
  name: string;
  templateWeightKg: number | null;
  /** Set when the sets are a % of 1RM: the input then asks for the 1RM, not a working weight. */
  percent: number | null;
  template: ExerciseTemplate | null;
}

interface RoutineGroup {
  routineId: string;
  routineTitle: string;
  exercises: WeightedExercise[];
}

export interface AssignProgramDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-selected program — skips the program picker step */
  program?: Program;
  /** Pre-selected client id — hides the client picker */
  clientId?: string;
  /** Display name for the pre-selected client */
  clientName?: string;
  onSuccess: () => void;
}

const PROGRAM_PAGE_SIZE = 8;

// ─── component ───────────────────────────────────────────────────────────────

export function AssignProgramDialog({
  open,
  onOpenChange,
  program: programProp,
  clientId: clientIdProp,
  clientName: clientNameProp,
  onSuccess,
}: AssignProgramDialogProps) {
  const t = useTranslations('AssignProgram');
  const locale = useLocale();

  const getInitialStep = useCallback((): Step => {
    return programProp ? 'configure' : 'program';
  }, [programProp]);

  const [step, setStep] = useState<Step>(getInitialStep);

  // ── program picker ────────────────────────────────────────────────────────
  const [selectedProgram, setSelectedProgram] = useState<Program | null>(programProp ?? null);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [programsLoading, setProgramsLoading] = useState(false);
  const [programSearch, setProgramSearch] = useState('');
  const [programPage, setProgramPage] = useState(1);
  const [programTotalPages, setProgramTotalPages] = useState(1);

  // ── client picker ─────────────────────────────────────────────────────────
  const needsClientPicker = !clientIdProp;
  const [selectedClientId, setSelectedClientId] = useState<string | null>(clientIdProp ?? null);
  const [selectedClientName, setSelectedClientName] = useState(clientNameProp ?? '');
  const [selectedClientAvatarUrl, setSelectedClientAvatarUrl] = useState<string | undefined>(
    undefined,
  );

  // ── schedule ──────────────────────────────────────────────────────────────
  /** 'date': the trainer schedules now. 'client': the client picks a start date later. */
  const [startMode, setStartMode] = useState<'date' | 'client'>('date');
  const [startDate, setStartDate] = useState('');
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [clientPickerOpen, setClientPickerOpen] = useState(false);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const dateFnsLocale = locale === 'hr' ? { locale: hrLocale } : undefined;

  // ── weights ───────────────────────────────────────────────────────────────
  const [routineGroups, setRoutineGroups] = useState<RoutineGroup[]>([]);
  const [weightsLoading, setWeightsLoading] = useState(false);
  const [weightsError, setWeightsError] = useState(false);
  const [weightValues, setWeightValues] = useState<Record<string, string>>({});
  const [infoExercise, setInfoExercise] = useState<ExerciseTemplate | null>(null);
  const [routineTitles, setRoutineTitles] = useState<Record<string, string>>({});

  // ── replace the client's current program ──────────────────────────────────
  const [currentAssignment, setCurrentAssignment] = useState<ProgramAssignment | null>(null);
  const [endCurrent, setEndCurrent] = useState(true);

  // ── idempotency ───────────────────────────────────────────────────────────
  const [createdAssignmentId, setCreatedAssignmentId] = useState<string | null>(null);
  // Template routine id → the client's copy of it (starting weights are keyed on the copy).
  const [copyRoutineIds, setCopyRoutineIds] = useState<Map<string, string> | null>(null);
  const [createdCopyId, setCreatedCopyId] = useState<string | null>(null);
  const [tmSaved, setTmSaved] = useState(false);

  // ─── derived ──────────────────────────────────────────────────────────────
  const todayISO = new Date().toLocaleDateString('en-CA');
  const canSubmit =
    !!selectedClientId &&
    (startMode === 'client' || !!startDate) &&
    !weightsError &&
    !weightsLoading;
  const hasWeights = routineGroups.some((g) => g.exercises.length > 0);
  const clientDisplayName = selectedClientName || t('this_client');

  const planned = useMemo(
    () =>
      selectedProgram && startMode === 'date' && startDate
        ? planSessionDates(selectedProgram, startDate)
        : [],
    [selectedProgram, startMode, startDate],
  );
  const weekOne = useMemo(() => firstWeek(planned, startDate), [planned, startDate]);
  const formatShort = (iso: string, pattern: string) =>
    format(new Date(`${iso}T00:00:00`), pattern, dateFnsLocale);

  // ─── reset ────────────────────────────────────────────────────────────────
  const reset = useCallback(() => {
    setStep(getInitialStep());
    setSelectedProgram(programProp ?? null);
    setPrograms([]);
    setProgramSearch('');
    setProgramPage(1);
    setProgramTotalPages(1);
    setSelectedClientId(clientIdProp ?? null);
    setSelectedClientName(clientNameProp ?? '');
    setSelectedClientAvatarUrl(undefined);
    setStartMode('date');
    setStartDate(suggestStartDate(new Date().toLocaleDateString('en-CA')));
    setDatePickerOpen(false);
    setClientPickerOpen(false);
    setRoutineGroups([]);
    setWeightValues({});
    setInfoExercise(null);
    setRoutineTitles({});
    setCurrentAssignment(null);
    setEndCurrent(true);
    setCreatedAssignmentId(null);
    setCopyRoutineIds(null);
    setCreatedCopyId(null);
    setTmSaved(false);
  }, [getInitialStep, programProp, clientIdProp, clientNameProp]);

  const handleOpenChange = (val: boolean) => {
    if (!val) reset();
    onOpenChange(val);
  };

  useEffect(() => {
    if (open) reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // ─── loaders ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!open || step !== 'program') return;
    const timer = setTimeout(
      () => {
        setProgramsLoading(true);
        getPrograms(locale, programPage, PROGRAM_PAGE_SIZE, programSearch || undefined)
          .then((res) => {
            setPrograms(res.data.items ?? []);
            setProgramTotalPages(res.data.total_pages ?? 1);
          })
          .catch(() => setPrograms([]))
          .finally(() => setProgramsLoading(false));
      },
      programSearch ? 300 : 0,
    );
    return () => clearTimeout(timer);
  }, [open, step, programPage, programSearch, locale]);

  const loadRoutineGroups = useCallback(
    async (prog: Program) => {
      setWeightsLoading(true);
      setWeightsError(false);
      try {
        const routineIds = [
          ...new Set(
            prog.week_templates.flatMap((wt) =>
              wt.days.filter((d) => d.routine_id).map((d) => d.routine_id!),
            ),
          ),
        ];
        const responses = await Promise.all(routineIds.map((id) => getRoutine(id, locale)));
        // Weight is scoped per routine (not globally per exercise): the same exercise can appear
        // in two different routines within a program (e.g. Bench Press in both "Push A" and
        // "Push B"), and those need independent starting weights.
        const groups: RoutineGroup[] = [];
        const titles: Record<string, string> = {};

        for (const res of responses) {
          const routine = res.data;
          if (!routine) continue;
          titles[routine.id] = routine.title;
          const exList: WeightedExercise[] = [];
          const seenInRoutine = new Set<string>();

          for (const ex of (routine.exercises ?? []) as Exercise[]) {
            if (seenInRoutine.has(ex.exercise_template_id)) continue;
            // Only these read a per-client weight (the training max). Plain sets carry their
            // weight on the set itself; the trainer changes those in Set targets.
            const hasWeightedSet = (ex.sets ?? []).some(
              (s) =>
                s.prescription_target_type === 'fixed_weight' ||
                s.prescription_target_type === 'percent_1rm',
            );
            if (!hasWeightedSet) continue;
            seenInRoutine.add(ex.exercise_template_id);

            const templateGrams =
              (ex.sets ?? []).find((s) => s.prescribed_weight_in_grams != null)
                ?.prescribed_weight_in_grams ?? null;
            const template = (ex.exercise_template ??
              ex.exerciseTemplate ??
              null) as ExerciseTemplate | null;
            exList.push({
              exercise_template_id: ex.exercise_template_id,
              weightKey: `${routine.id}:${ex.exercise_template_id}`,
              // Prefer the live, locale-resolved template name over the routine's frozen title
              // (ex.title is set once at authoring time and doesn't re-localize afterwards).
              name: template?.name || ex.title || ex.exercise_template_id,
              templateWeightKg: templateGrams != null ? templateGrams / 1000 : null,
              percent:
                (ex.sets ?? []).find((s) => s.prescription_target_type === 'percent_1rm')
                  ?.prescribed_percent_1rm ?? null,
              template,
            });
          }

          if (exList.length > 0) {
            groups.push({ routineId: routine.id, routineTitle: routine.title, exercises: exList });
          }
        }
        setRoutineGroups(groups);
        setRoutineTitles(titles);
      } catch {
        // Don't fall through to "no starting weights needed": the trainer would
        // assign a %1RM program without its starting weights.
        setRoutineGroups([]);
        setWeightsError(true);
      } finally {
        setWeightsLoading(false);
      }
    },
    [locale],
  );

  useEffect(() => {
    if (!open || step !== 'configure') return;
    if (selectedProgram) loadRoutineGroups(selectedProgram);
  }, [open, step, selectedProgram, loadRoutineGroups]);

  useEffect(() => {
    if (!open || !selectedClientId) {
      setCurrentAssignment(null);
      return;
    }
    let cancelled = false;
    getClientProgramAssignments(selectedClientId, locale, 1, 10)
      .then((res) => {
        if (cancelled) return;
        const current =
          (res.items ?? []).find((a) => a.status === 'active') ??
          (res.items ?? []).find((a) => a.status === 'pending_selection') ??
          null;
        setCurrentAssignment(current);
        setEndCurrent(true);
      })
      .catch(() => !cancelled && setCurrentAssignment(null));
    return () => {
      cancelled = true;
    };
  }, [open, selectedClientId, locale]);

  // ─── submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!selectedProgram || !selectedClientId) return;
    setStep('submitting');
    try {
      let assignmentId = createdAssignmentId;
      let copyId = createdCopyId;
      let copyWeeks: Pick<Program, 'week_templates'> | null = null;
      if (!assignmentId) {
        const res = await assignProgram(selectedProgram.id, selectedClientId, locale);
        assignmentId = res.assignment_id;
        copyId = res.id;
        setCreatedAssignmentId(assignmentId);
        setCreatedCopyId(copyId);
        if (res.week_templates) copyWeeks = { week_templates: res.week_templates };
      }

      let routineIds = copyRoutineIds;
      if (!routineIds && hasWeights && copyId) {
        routineIds = mapCopiedRoutineIds(
          selectedProgram,
          copyWeeks ?? (await getProgram(copyId, locale)),
        );
        setCopyRoutineIds(routineIds);
      }

      if (!tmSaved) {
        const maxes = routineGroups
          .flatMap((group) =>
            group.exercises.map((ex) => ({
              routine_id: routineIds?.get(group.routineId),
              exercise_template_id: ex.exercise_template_id,
              kg: weightValues[ex.weightKey],
            })),
          )
          .filter(
            (m): m is typeof m & { routine_id: string } =>
              !!m.routine_id && m.kg?.trim() !== '' && !isNaN(Number(m.kg)) && Number(m.kg) > 0,
          )
          .map(({ routine_id, exercise_template_id, kg }) => ({
            routine_id,
            exercise_template_id,
            load_in_grams: Math.round(Number(kg) * 1000),
          }));
        // A failure here must stop the flow: the trainer would otherwise believe the
        // starting weights were saved. The assignment id is kept, so a retry doesn't
        // create a second assignment.
        if (maxes.length > 0) await updateTrainingMaxes(assignmentId, maxes, locale);
        setTmSaved(true);
      }

      if (startMode === 'date') {
        await scheduleAssignment(
          assignmentId,
          { start_date: startDate, client_timezone: timezone },
          locale,
        );
      }

      // End the program being replaced only after the new one is in place.
      if (currentAssignment && endCurrent) {
        try {
          await cancelProgramAssignment(currentAssignment.id, locale);
        } catch {
          toast.error(
            t('replace_failed', {
              program: currentAssignment.program_title || t('current_program'),
            }),
          );
        }
      }
      setStep('done');
      onSuccess();
    } catch (error) {
      toast.error(getToastErrorMessage(error));
      setStep('configure');
    }
  };

  // ─── render ───────────────────────────────────────────────────────────────
  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-3xl max-h-[88vh] flex flex-col overflow-hidden p-0 gap-0">
          {/* ── done ── */}
          {step === 'done' && (
            <div className="flex flex-col items-center gap-4 py-12 px-6 text-center">
              <CheckCircle2 className="w-12 h-12 text-green-500" />
              <div className="space-y-1">
                <DialogTitle>{t('success_title')}</DialogTitle>
                <DialogDescription>
                  {startMode === 'client'
                    ? t('success_desc_client_choice', { name: clientDisplayName })
                    : t('success_desc')}
                </DialogDescription>
              </div>
              <Button onClick={() => handleOpenChange(false)}>{t('done')}</Button>
            </div>
          )}

          {/* ── submitting ── */}
          {step === 'submitting' && (
            <div className="flex flex-col items-center gap-3 py-16 px-6">
              <Loader2 className="w-7 h-7 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">{t('submitting')}</p>
            </div>
          )}

          {/* ── program picker ── */}
          {step === 'program' && (
            <>
              <div className="px-6 pt-6 pb-4 border-b border-border shrink-0">
                <DialogTitle>{t('title')}</DialogTitle>
                <DialogDescription className="mt-1">{t('program_desc')}</DialogDescription>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={t('search_programs')}
                    value={programSearch}
                    onChange={(e) => {
                      setProgramSearch(e.target.value);
                      setProgramPage(1);
                    }}
                    className="pl-9"
                  />
                </div>

                <div className="border rounded-lg overflow-hidden">
                  {programsLoading ? (
                    <div className="flex items-center justify-center h-52">
                      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    </div>
                  ) : programs.length === 0 ? (
                    <div className="flex items-center justify-center h-52 text-sm text-muted-foreground">
                      {programSearch ? t('no_programs_found') : t('no_programs')}
                    </div>
                  ) : (
                    <div className="divide-y">
                      {programs.map((prog) => {
                        const isSelected = selectedProgram?.id === prog.id;
                        return (
                          <button
                            key={prog.id}
                            type="button"
                            onClick={() => setSelectedProgram(prog)}
                            className={cn(
                              'w-full flex items-center gap-3 px-4 py-3 text-left transition-colors',
                              isSelected ? 'bg-primary/5' : 'hover:bg-muted/50',
                            )}
                          >
                            <span
                              className={cn(
                                'flex-none w-4 h-4 rounded-full border-2 shrink-0',
                                isSelected ? 'bg-primary border-primary' : 'border-border',
                              )}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate">{prog.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {t('weeksCount', { count: prog.duration_weeks })}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {programTotalPages > 1 && (
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setProgramPage((p) => Math.max(1, p - 1))}
                      disabled={programPage === 1}
                    >
                      ←
                    </Button>
                    <span>
                      {programPage} / {programTotalPages}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setProgramPage((p) => Math.min(programTotalPages, p + 1))}
                      disabled={programPage === programTotalPages}
                    >
                      →
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex justify-end px-6 py-4 border-t border-border shrink-0">
                <Button onClick={() => setStep('configure')} disabled={!selectedProgram}>
                  {t('next')}
                </Button>
              </div>
            </>
          )}

          {/* ── configure ── */}
          {step === 'configure' && (
            <>
              {/* header */}
              <div className="px-6 pt-6 pb-4 border-b border-border shrink-0">
                <DialogTitle>
                  {selectedProgram
                    ? t('title_with_program', { name: selectedProgram.title })
                    : t('title')}
                </DialogTitle>
                {!needsClientPicker && selectedClientName && (
                  <DialogDescription className="mt-1">{selectedClientName}</DialogDescription>
                )}
              </div>

              {/* client + start date — compact full-width strip */}
              <div className="px-6 py-3 border-b border-border shrink-0 flex flex-wrap items-center gap-x-6 gap-y-3">
                {needsClientPicker && (
                  <div className="flex items-center gap-4">
                    <Label
                      htmlFor="client-picker-trigger"
                      className="text-xs font-semibold uppercase tracking-wider text-muted-foreground shrink-0"
                    >
                      {t('client_label')}
                    </Label>
                    <Popover open={clientPickerOpen} onOpenChange={setClientPickerOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          id="client-picker-trigger"
                          variant="outline"
                          className={cn(
                            'w-56 justify-start text-left font-normal',
                            !selectedClientName && 'text-muted-foreground',
                          )}
                        >
                          {selectedClientName ? (
                            <Avatar className="size-5">
                              <AvatarImage src={selectedClientAvatarUrl} alt={selectedClientName} />
                              <AvatarFallback className="text-[9px] font-medium bg-primary/10 text-primary">
                                {getInitials(selectedClientName)}
                              </AvatarFallback>
                            </Avatar>
                          ) : (
                            <User className="size-4" />
                          )}
                          <span className="truncate">
                            {selectedClientName || t('client_label')}
                          </span>
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-72 p-3" align="start">
                        <ClientPicker
                          locale={locale}
                          selectedClientId={selectedClientId}
                          onSelect={(client: PickedClient) => {
                            setSelectedClientId(client.id);
                            setSelectedClientName(client.name);
                            setSelectedClientAvatarUrl(client.avatarUrl);
                            setClientPickerOpen(false);
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                )}

                <div className="flex flex-col gap-2 min-w-0 w-full">
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      id="start-mode-label"
                      className="text-xs font-semibold uppercase tracking-wider text-muted-foreground shrink-0"
                    >
                      {t('start_label')}
                    </span>
                    <div
                      role="radiogroup"
                      aria-labelledby="start-mode-label"
                      className="inline-flex rounded-full bg-muted p-1"
                    >
                      {(['date', 'client'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          role="radio"
                          aria-checked={startMode === mode}
                          onClick={() => setStartMode(mode)}
                          className={cn(
                            'h-8 px-4 rounded-full text-sm transition-colors',
                            startMode === mode
                              ? 'bg-background text-foreground shadow-sm'
                              : 'text-muted-foreground hover:text-foreground',
                          )}
                        >
                          {mode === 'date'
                            ? t('start_on_date')
                            : t('start_client_choice', { name: clientDisplayName })}
                        </button>
                      ))}
                    </div>
                  </div>

                  {startMode === 'client' ? (
                    <p className="text-sm text-muted-foreground">
                      {t('start_client_choice_hint', { name: clientDisplayName })}
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <Label htmlFor="start-date" className="sr-only">
                        {t('start_date_label')}
                      </Label>
                      <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            id="start-date"
                            variant="outline"
                            className={cn(
                              'w-44 justify-start text-left font-normal',
                              !startDate && 'text-muted-foreground',
                            )}
                          >
                            <CalendarIcon className="size-4" />
                            <span className="truncate">
                              {startDate
                                ? format(
                                    new Date(`${startDate}T00:00:00`),
                                    datePattern('dayMonthYear', locale),
                                    dateFnsLocale,
                                  )
                                : t('start_date_label')}
                            </span>
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            locale={locale === 'hr' ? hrDayPickerLocale : undefined}
                            selected={startDate ? new Date(`${startDate}T00:00:00`) : undefined}
                            onSelect={(date) => {
                              if (date) setStartDate(format(date, 'yyyy-MM-dd'));
                              setDatePickerOpen(false);
                            }}
                            disabled={{ before: new Date(`${todayISO}T00:00:00`) }}
                            autoFocus
                          />
                        </PopoverContent>
                      </Popover>
                      {startDate && (
                        <p className="text-sm text-muted-foreground">
                          <span className="font-medium text-foreground">{t('first_week')}:</span>{' '}
                          {weekOne.length === 0
                            ? t('first_week_empty')
                            : weekOne
                                .map((p) =>
                                  `${formatShort(p.date, datePattern('weekdayDay', locale))} ${routineTitles[p.routineId] ?? ''}`.trim(),
                                )
                                .join(' · ')}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {currentAssignment && (
                <div className="px-6 pt-4 shrink-0">
                  <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 space-y-3">
                    <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <TriangleAlert className="size-4 text-warning shrink-0" aria-hidden />
                      {t(
                        currentAssignment.status === 'active'
                          ? 'replace_title'
                          : 'replace_pending_title',
                        {
                          name: clientDisplayName,
                          program: currentAssignment.program_title || t('current_program'),
                        },
                      )}
                    </p>
                    <div className="flex items-start gap-3">
                      <Checkbox
                        id="end-current-program"
                        checked={endCurrent}
                        onCheckedChange={(v) => setEndCurrent(v === true)}
                        className="mt-0.5"
                      />
                      <Label
                        htmlFor="end-current-program"
                        className="flex flex-col items-start gap-1 font-normal cursor-pointer"
                      >
                        <span className="text-sm text-foreground">
                          {t('replace_end', {
                            program: currentAssignment.program_title || t('current_program'),
                          })}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {t('replace_end_hint')}
                        </span>
                      </Label>
                    </div>
                  </div>
                </div>
              )}

              {/* body: weights (full width — client is now selected in the strip above) */}
              <div className="flex-1 min-h-0 overflow-y-auto">
                <div className="px-6 py-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">
                    {t('weights_title')}
                  </p>

                  {weightsLoading ? (
                    <div className="flex items-center justify-center py-16">
                      <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                    </div>
                  ) : weightsError ? (
                    <div className="flex flex-col items-center gap-3 py-8 text-center">
                      <p className="text-sm text-muted-foreground">{t('weights_error')}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => selectedProgram && loadRoutineGroups(selectedProgram)}
                      >
                        {t('retry')}
                      </Button>
                    </div>
                  ) : !hasWeights ? (
                    <p className="text-sm text-muted-foreground py-8 text-center">
                      {t('weights_none')}
                    </p>
                  ) : (
                    <div className="space-y-6">
                      {routineGroups.map((group) => (
                        <div key={group.routineId}>
                          <p className="text-sm font-semibold mb-2">{group.routineTitle}</p>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                            {group.exercises.map((ex) => (
                              <div key={ex.weightKey} className="flex items-center gap-2 min-w-0">
                                <button
                                  type="button"
                                  disabled={!ex.template}
                                  onClick={() => ex.template && setInfoExercise(ex.template)}
                                  className={cn(
                                    'flex-1 flex items-center gap-2 min-w-0 text-left rounded-md -mx-1 px-1 py-0.5 transition-colors',
                                    ex.template && 'hover:bg-muted/60 cursor-pointer',
                                  )}
                                >
                                  {ex.template?.image_url ? (
                                    <Image
                                      src={ex.template.image_url}
                                      alt={ex.name}
                                      width={24}
                                      height={24}
                                      className="w-6 h-6 rounded-full object-cover shrink-0"
                                    />
                                  ) : (
                                    <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center shrink-0">
                                      <Dumbbell className="h-3 w-3 text-muted-foreground/60" />
                                    </div>
                                  )}
                                  <span
                                    className={cn(
                                      'text-sm text-muted-foreground truncate min-w-0',
                                      ex.template && 'hover:text-foreground',
                                    )}
                                  >
                                    {ex.name}
                                  </span>
                                </button>
                                <div className="flex items-center gap-1 shrink-0">
                                  <Input
                                    type="number"
                                    min={0}
                                    step={0.5}
                                    placeholder={
                                      ex.templateWeightKg != null
                                        ? String(ex.templateWeightKg)
                                        : '—'
                                    }
                                    aria-label={
                                      ex.percent != null
                                        ? t('starting_1rm_for', { exercise: ex.name })
                                        : t('starting_weight_for', { exercise: ex.name })
                                    }
                                    value={weightValues[ex.weightKey] ?? ''}
                                    onChange={(e) =>
                                      setWeightValues((prev) => ({
                                        ...prev,
                                        [ex.weightKey]: e.target.value,
                                      }))
                                    }
                                    className="w-20 text-right tabular-nums h-8 text-sm [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                  />
                                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                                    {ex.percent != null ? t('unit_kg_1rm') : 'kg'}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                      <p className="text-xs text-muted-foreground">{t('weights_hint')}</p>
                      {routineGroups.some((g) => g.exercises.some((e) => e.percent != null)) && (
                        <p className="text-xs text-muted-foreground">{t('weights_hint_percent')}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* footer */}
              <div className="flex items-center justify-between px-6 py-4 border-t border-border shrink-0">
                {!programProp ? (
                  <Button variant="outline" onClick={() => setStep('program')}>
                    {t('back')}
                  </Button>
                ) : (
                  <div />
                )}
                <div className="flex items-center gap-4">
                  {planned.length > 0 && (
                    <span className="hidden sm:inline text-xs text-muted-foreground tabular-nums">
                      {t('plan_summary', {
                        count: planned.length,
                        from: formatShort(planned[0].date, datePattern('dayMonth', locale)),
                        to: formatShort(
                          planned[planned.length - 1].date,
                          datePattern('dayMonth', locale),
                        ),
                      })}
                    </span>
                  )}
                  <Button onClick={handleSubmit} disabled={!canSubmit}>
                    {t('assign_action')}
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {infoExercise && (
        <ExerciseTemplateInfoModal
          template={infoExercise}
          open={!!infoExercise}
          onOpenChange={(next) => !next && setInfoExercise(null)}
        />
      )}
    </>
  );
}
