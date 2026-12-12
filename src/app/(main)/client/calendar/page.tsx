'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { CalendarIcon, AlertTriangle, MoreHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import {
  getProgramAssignments,
  getScheduledSessions,
  getProgram,
  getSyncRoutines,
  rescheduleSession,
  completeSession,
  getPersonalRecords,
  getAssignmentSessions,
} from '@/lib/services';
import {
  getTodayInTimezone,
  buildCalendarSessions,
  groupSessionsByDate,
  getUpcomingSessions,
  getProgramWeek,
  apiDateToInputDate,
} from '@/lib/calendar-utils';
import { containerVariants, itemVariants } from '@/lib/animations';
import type {
  ProgramAssignment,
  ScheduledSession,
  CalendarSession,
  Program,
} from '@/models/program';
import type { Routine } from '@/models/routine';
import type { PersonalRecord } from '@/models/personal-record';
import { CalendarGrid } from '@/components/calendar/calendar-grid';
import { UpcomingPanel } from '@/components/calendar/upcoming-panel';
import { CatchUpPanel } from '@/components/calendar/catch-up-panel';
import { SessionSheet } from '@/components/calendar/session-sheet';
import { NextUpBanner } from '@/components/calendar/next-up-banner';
import { CalendarSkeleton } from '@/components/calendar/calendar-skeleton';
import { MoveDayDialog } from '@/components/calendar/move-day-dialog';
import { StartProgramHero } from '@/components/calendar/start-program-hero';
import { CancelProgramDialog } from '@/components/calendar/cancel-program-dialog';
import { ProgramSwitcher, type PastProgramItem } from '@/components/calendar/program-switcher';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';

export default function CalendarPage() {
  const t = useTranslations('Calendar');
  const locale = useLocale();

  // Raw synced data
  const [assignment, setAssignment] = useState<ProgramAssignment | null>(null);
  const [rawSessions, setRawSessions] = useState<ScheduledSession[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [program, setProgram] = useState<Program | null>(null);
  const [personalRecords, setPersonalRecords] = useState<PersonalRecord[]>([]);

  const [selectedSession, setSelectedSession] = useState<CalendarSession | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetIntent, setSheetIntent] = useState<'complete' | 'reschedule' | null>(null);
  const [moveOpen, setMoveOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [routinesLoading, setRoutinesLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tzWarning, setTzWarning] = useState(false);

  // Past (completed / cancelled) programs, opened read-only from the switcher.
  const [pastAssignments, setPastAssignments] = useState<ProgramAssignment[]>([]);
  const [programTitles, setProgramTitles] = useState<Map<string, string>>(new Map());
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [pastSessions, setPastSessions] = useState<ScheduledSession[]>([]);
  const [pastLoading, setPastLoading] = useState(false);
  const [pastError, setPastError] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [assignmentsData, sessionsData] = await Promise.all([
        getProgramAssignments(locale),
        getScheduledSessions(locale),
      ]);

      const activeAssignment =
        assignmentsData.find((a) => a.status === 'active') ??
        assignmentsData.find((a) => a.status === 'pending_selection') ??
        null;
      setAssignment(activeAssignment);

      // Most recently ended first (a program cancelled before it started has a later start
      // date than one that ran). Titles come from each program copy; a failed one shows untitled.
      const past = assignmentsData
        .filter((a) => a.status === 'completed' || a.status === 'cancelled')
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      setPastAssignments(past);
      Promise.allSettled(past.map((a) => getProgram(a.program_id, locale))).then((results) => {
        const titles = new Map<string, string>();
        results.forEach((r) => {
          if (r.status === 'fulfilled') titles.set(r.value.id, r.value.title);
        });
        setProgramTitles(titles);
      });

      if (!activeAssignment) {
        // Past programs still need routine titles for their calendars.
        getSyncRoutines(locale)
          .then(setRoutines)
          .catch(() => {})
          .finally(() => setRoutinesLoading(false));
        return;
      }

      // Waiting for the client to pick a start date: there are no sessions yet, only the
      // program to preview. Its load is blocking so a failure shows the retry state.
      if (activeAssignment.status === 'pending_selection') {
        setRawSessions([]);
        setProgram(await getProgram(activeAssignment.program_id, locale));
        getSyncRoutines(locale)
          .then(setRoutines)
          .catch(() => {})
          .finally(() => setRoutinesLoading(false));
        return;
      }

      if (!activeAssignment.client_timezone) setTzWarning(true);

      setRawSessions(sessionsData.filter((s) => s.assignment_id === activeAssignment.id));

      // Load routines, program metadata, and personal records in parallel — all non-blocking to grid render
      getSyncRoutines(locale)
        .then(setRoutines)
        .catch(() => {})
        .finally(() => setRoutinesLoading(false));
      getProgram(activeAssignment.program_id, locale)
        .then(setProgram)
        .catch(() => {});
      getPersonalRecords(locale)
        .then(setPersonalRecords)
        .catch(() => {});
    } catch {
      setError(t('errorMessage'));
    } finally {
      setIsLoading(false);
    }
  }, [locale, t]);

  useEffect(() => {
    load();
  }, [load]);

  // Derive all calendar data from raw state — re-runs automatically when routines load
  const isPending = assignment?.status === 'pending_selection';

  const today = useMemo(
    () =>
      getTodayInTimezone(
        assignment?.client_timezone ||
          // Not scheduled yet: the start date is picked in the browser's timezone.
          (assignment?.status === 'pending_selection'
            ? Intl.DateTimeFormat().resolvedOptions().timeZone
            : null) ||
          // No timezone saved (or no current program): the browser's beats UTC.
          Intl.DateTimeFormat().resolvedOptions().timeZone,
      ),
    [assignment],
  );

  const calendarSessions = useMemo(
    () => buildCalendarSessions(rawSessions, routines, today),
    [rawSessions, routines, today],
  );

  const sessionsByDate = useMemo(() => groupSessionsByDate(calendarSessions), [calendarSessions]);

  const upcomingSessions = useMemo(
    () => getUpcomingSessions(calendarSessions, today),
    [calendarSessions, today],
  );

  const programWeek = useMemo(() => {
    if (!program || !assignment?.start_date) return null;
    return getProgramWeek(today, apiDateToInputDate(assignment.start_date));
  }, [program, assignment, today]);

  // Map exercise_template_id → 1RM in grams, from the client's estimated_1rm PRs.
  // Fallback base for %1RM prescription display when no routine-specific Training Max exists.
  const estimated1RMByExercise = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of personalRecords) {
      if (r.record_type === 'estimated_1rm' && r.load_in_grams != null) {
        if (r.load_in_grams > (map.get(r.exercise_template_id) ?? -1)) {
          map.set(r.exercise_template_id, r.load_in_grams);
        }
      }
    }
    return map;
  }, [personalRecords]);

  // Map "routineId:exerciseTemplateId" → 1RM in grams, from trainer-set Training Maxes.
  // Scoped per routine — the same exercise can have a different Training Max in another
  // routine within the same program (e.g. Bench Press in "Push A" vs "Push B").
  const trainingMaxByRoutineExercise = useMemo(() => {
    const map = new Map<string, number>();
    for (const tm of assignment?.training_maxes ?? []) {
      map.set(`${tm.routine_id}:${tm.exercise_template_id}`, tm.load_in_grams);
    }
    return map;
  }, [assignment?.training_maxes]);

  const openSession = useCallback(
    (session: CalendarSession, intent: 'complete' | 'reschedule' | null = null) => {
      setSelectedSession(session);
      setSheetIntent(intent);
      setSheetOpen(true);
    },
    [],
  );

  const missedSessions = useMemo(
    () => calendarSessions.filter((s) => s.status === 'missed'),
    [calendarSessions],
  );

  const handleReschedule = useCallback(
    async (sessionId: string, newDate: string) => {
      const updated = await rescheduleSession(sessionId, newDate, locale);
      setRawSessions((prev) => prev.map((s) => (s.id === sessionId ? updated : s)));
      setSheetOpen(false);
    },
    [locale],
  );

  const handleComplete = useCallback(
    async (
      sessionId: string,
      exercises: Parameters<typeof completeSession>[2],
      durationMinutes: number | null,
    ) => {
      const session = calendarSessions.find((s) => s.id === sessionId);
      if (!session) throw new Error('Session not found');

      // The sets as the client logged them (pre-filled with the plan in the sheet).
      const result = await completeSession(
        sessionId,
        session.routineId,
        exercises,
        session.routineTitle,
        t('loggedFromCalendar'),
        durationMinutes,
        locale,
      );
      setRawSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, status: 'done' as const } : s)),
      );
      setSheetOpen(false);

      if (result.new_records && result.new_records.length > 0) {
        toast.success(t('newRecords', { count: result.new_records.length }), { duration: 5000 });
      } else {
        toast.success(t('completeSuccess'));
      }
    },
    [calendarSessions, locale, t],
  );

  // ── past program view ──
  const viewing = useMemo(
    () => pastAssignments.find((a) => a.id === viewingId) ?? null,
    [pastAssignments, viewingId],
  );

  const viewPast = useCallback(
    async (id: string | null) => {
      setViewingId(id);
      setSheetOpen(false);
      if (!id) return;
      setPastLoading(true);
      setPastError(false);
      try {
        setPastSessions(await getAssignmentSessions(id, locale));
      } catch {
        setPastError(true);
      } finally {
        setPastLoading(false);
      }
    },
    [locale],
  );

  const pastCalendarSessions = useMemo(
    () => buildCalendarSessions(pastSessions, routines, today),
    [pastSessions, routines, today],
  );
  const pastSessionsByDate = useMemo(
    () => groupSessionsByDate(pastCalendarSessions),
    [pastCalendarSessions],
  );
  const pastLastDate = pastCalendarSessions.length
    ? pastCalendarSessions[pastCalendarSessions.length - 1].scheduledDate
    : undefined;
  const pastDone = pastCalendarSessions.filter((s) => s.status === 'done').length;

  const dateLocale = locale === 'hr' ? 'hr-HR' : 'en-US';
  const pastItems: PastProgramItem[] = useMemo(
    () =>
      pastAssignments.map((a) => {
        const start = a.start_date ? apiDateToInputDate(a.start_date) : null;
        const date = start
          ? new Intl.DateTimeFormat(dateLocale, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              timeZone: 'UTC',
            }).format(new Date(`${start}T00:00:00Z`))
          : null;
        return {
          id: a.id,
          title: programTitles.get(a.program_id) || t('untitledProgram'),
          status: a.status as PastProgramItem['status'],
          // Cancelled before its first day: it never actually started.
          startLabel:
            start && date
              ? start > today
                ? t('wasDueToStart', { date })
                : t('startedOn', { date })
              : null,
        };
      }),
    [pastAssignments, programTitles, dateLocale, today, t],
  );
  const viewingItem = pastItems.find((p) => p.id === viewingId) ?? null;

  const cancelCounts = useMemo(() => {
    const counts = { planned: 0, missed: 0, done: 0 };
    for (const s of calendarSessions) counts[s.status] += 1;
    return counts;
  }, [calendarSessions]);

  const routineTitles = useMemo(() => new Map(routines.map((r) => [r.id, r.title])), [routines]);

  const selectedRoutine = useMemo(
    () =>
      selectedSession ? (routines.find((r) => r.id === selectedSession.routineId) ?? null) : null,
    [selectedSession, routines],
  );

  return (
    <motion.div
      className="flex flex-col h-full overflow-auto"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {tzWarning && (
        <motion.div
          variants={itemVariants}
          // Mounts after the page has animated in, so it starts its own entrance.
          initial="hidden"
          animate="visible"
          className="flex items-center gap-2 px-4 py-2.5 bg-warning/10 border-b border-warning/20 text-warning text-sm"
        >
          <AlertTriangle className="w-4 h-4 flex-none" />
          <span>{t('tzWarning')}</span>
        </motion.div>
      )}

      <div className="flex-1 p-4 md:p-6 space-y-4">
        <motion.div variants={itemVariants}>
          <PageHeader
            title={t('title')}
            description={
              viewingItem
                ? `${viewingItem.title} · ${t(`programStatus.${viewingItem.status}`)}`
                : program && isPending
                  ? t('startPageDescription', { program: program.title })
                  : program && programWeek
                    ? `${program.title} · ${t('weekOf', { week: programWeek, total: program.duration_weeks })}`
                    : program && assignment?.start_date
                      ? `${program.title} · ${t('startsOn', {
                          date: new Intl.DateTimeFormat(locale === 'hr' ? 'hr-HR' : 'en-US', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                            timeZone: 'UTC',
                          }).format(
                            new Date(`${apiDateToInputDate(assignment.start_date)}T00:00:00Z`),
                          ),
                        })}`
                      : ''
            }
            action={
              assignment && program && !viewing ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="rounded-full size-10"
                      aria-label={t('programOptions')}
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-60">
                    {!isPending && (
                      <>
                        <DropdownMenuItem
                          onSelect={() => setMoveOpen(true)}
                          className="flex-col items-start gap-0.5"
                        >
                          <span>{t('moveDay')}</span>
                          <span className="text-xs text-muted-foreground">{t('moveDayHint')}</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </>
                    )}
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onSelect={() => setCancelOpen(true)}
                    >
                      {t('cancelProgram')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : undefined
            }
          />
        </motion.div>

        {!isLoading && !error && (
          <ProgramSwitcher
            currentTitle={assignment && program ? program.title : null}
            past={pastItems}
            viewingId={viewingId}
            onSelect={viewPast}
          />
        )}

        {isLoading ? (
          <CalendarSkeleton />
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
            <CalendarIcon className="w-10 h-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button variant="outline" size="sm" onClick={load}>
              {t('retry')}
            </Button>
          </div>
        ) : viewing && viewingItem ? (
          <motion.div
            key={viewing.id}
            variants={itemVariants}
            // Mounts after the page has animated in, so it starts its own entrance.
            initial="hidden"
            animate="visible"
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3">
              <span className="text-sm flex-1 min-w-[200px]">
                {t('viewingPast', {
                  program: viewingItem.title,
                  status: t(`programStatus.${viewingItem.status}`),
                })}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => viewPast(null)}
              >
                {assignment ? t('backToCurrent') : t('closePast')}
              </Button>
            </div>
            {pastLoading ? (
              <CalendarSkeleton />
            ) : pastError ? (
              <div className="flex flex-col items-center gap-3 py-14 text-center">
                <p className="text-sm text-muted-foreground">{t('errorMessage')}</p>
                <Button variant="outline" size="sm" onClick={() => viewPast(viewing.id)}>
                  {t('retry')}
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_0.95fr] gap-4 items-start">
                <CalendarGrid
                  key={viewing.id}
                  sessionsByDate={pastSessionsByDate}
                  today={today}
                  onSessionClick={openSession}
                  initialDate={pastLastDate}
                />
                <section
                  aria-label={t('pastSummary')}
                  className="bg-card border border-border rounded-xl p-4 space-y-1"
                >
                  <p className="text-[13px] font-semibold tracking-wide">{t('pastSummary')}</p>
                  <p className="text-sm text-muted-foreground tabular-nums">
                    {t('pastDoneOf', { done: pastDone, total: pastCalendarSessions.length })}
                  </p>
                  {viewingItem.startLabel && (
                    <p className="text-sm text-muted-foreground">{viewingItem.startLabel}</p>
                  )}
                </section>
              </div>
            )}
          </motion.div>
        ) : !assignment ? (
          <motion.div
            variants={itemVariants}
            // Mounts after the page has animated in, so it starts its own entrance.
            initial="hidden"
            animate="visible"
            className="flex flex-col items-center justify-center gap-3 py-20 text-center"
          >
            <CalendarIcon className="w-10 h-10 text-muted-foreground" />
            <p className="font-medium">{t('noProgram')}</p>
            <p className="text-sm text-muted-foreground max-w-xs">{t('noProgramDescription')}</p>
          </motion.div>
        ) : isPending ? (
          <motion.div
            variants={itemVariants}
            // Mounts after the page has animated in, so it starts its own entrance.
            initial="hidden"
            animate="visible"
          >
            <StartProgramHero
              assignment={assignment}
              program={program}
              routineTitles={routineTitles}
              today={today}
              onStarted={load}
            />
          </motion.div>
        ) : (
          <>
            <NextUpBanner
              session={upcomingSessions[0] ?? null}
              today={today}
              onOpen={openSession}
            />

            <motion.div
              variants={itemVariants}
              // Mounts after the page has animated in, so it starts its own entrance.
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 lg:grid-cols-[1.55fr_0.95fr] gap-4 items-start"
            >
              <CalendarGrid
                sessionsByDate={sessionsByDate}
                today={today}
                onSessionClick={openSession}
              />
              <div className="space-y-4">
                <CatchUpPanel
                  sessions={missedSessions}
                  onDoNow={(s) => openSession(s, 'complete')}
                  onMove={(s) => openSession(s, 'reschedule')}
                />
                <UpcomingPanel
                  sessions={upcomingSessions.slice(0, 8)}
                  onOpen={(s) => openSession(s)}
                />
              </div>
            </motion.div>
          </>
        )}
      </div>

      <SessionSheet
        takenDates={calendarSessions.filter((s) => s.status !== 'done').map((s) => s.scheduledDate)}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        intent={sheetIntent}
        session={selectedSession}
        routine={selectedRoutine}
        routinesLoading={routinesLoading}
        today={today}
        onReschedule={viewing ? undefined : handleReschedule}
        onComplete={viewing ? undefined : handleComplete}
        estimated1RMByExercise={estimated1RMByExercise}
        trainingMaxByRoutineExercise={trainingMaxByRoutineExercise}
      />

      {assignment && program && (
        <CancelProgramDialog
          open={cancelOpen}
          onOpenChange={setCancelOpen}
          assignmentId={assignment.id}
          programTitle={program.title}
          counts={cancelCounts}
          locale={locale}
          onMoveDayInstead={isPending ? undefined : () => setMoveOpen(true)}
          onCancelled={load}
        />
      )}

      {assignment && program && !isPending && (
        <MoveDayDialog
          open={moveOpen}
          onOpenChange={setMoveOpen}
          assignmentId={assignment.id}
          program={program}
          overrides={assignment.weekday_overrides}
          sessions={calendarSessions}
          routineTitles={routineTitles}
          today={today}
          locale={locale}
          onMoved={load}
        />
      )}
    </motion.div>
  );
}
