'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { format } from 'date-fns';
import { datePattern } from '@/lib/date-utils';
import { hr as hrLocale } from 'date-fns/locale';
import { hr as hrDayPickerLocale } from 'react-day-picker/locale';
import {
  CalendarDays,
  CalendarIcon,
  ChevronDown,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CalendarGrid } from '@/components/calendar/calendar-grid';
import { CalendarSkeleton } from '@/components/calendar/calendar-skeleton';
import { SessionSheet } from '@/components/calendar/session-sheet';
import { UpcomingPanel } from '@/components/calendar/upcoming-panel';
import { MoveDayDialog } from '@/components/calendar/move-day-dialog';
import {
  buildCalendarSessions,
  getProgramWeek,
  getTodayInTimezone,
  getUpcomingSessions,
  groupSessionsByDate,
  summarizeProgramWeek,
  apiDateToInputDate,
} from '@/lib/calendar-utils';
import { suggestStartDate, weekPattern } from '@/lib/program-start';
import {
  createChat,
  getAssignmentSessions,
  getProgram,
  getRoutine,
  getWorkout,
  rescheduleSession,
  scheduleAssignment,
} from '@/lib/services';
import { getToastErrorMessage } from '@/lib/errorHandler';
import { cn } from '@/lib/utils';
import type {
  CalendarSession,
  Program,
  ProgramAssignment,
  ScheduledSession,
} from '@/models/program';
import type { Routine, Workout } from '@/models/routine';
import { WorkoutDetailDialog } from './workout-detail-dialog';
import { TargetsSheet } from './targets-sheet';

interface ClientProgramTabProps {
  clientId: string;
  /** Client's first name, used in copy and the check-in message. */
  clientFirstName: string;
  locale: string;
  /** Every assignment this trainer made for the client (any status), or null while loading. */
  assignments: ProgramAssignment[] | null;
  onAssign: () => void;
  onCancel: (assignmentId: string, programTitle: string) => void;
  /** Reload the assignment list (after scheduling). */
  onChanged: () => void;
}

const isCurrent = (a: ProgramAssignment) =>
  a.status === 'active' || a.status === 'pending_selection';

export function ClientProgramTab({
  clientId,
  clientFirstName,
  locale,
  assignments,
  onAssign,
  onCancel,
  onChanged,
}: ClientProgramTabProps) {
  const t = useTranslations('ClientProgram');
  const tCal = useTranslations('Calendar');
  const router = useRouter();
  const dateLocale = locale === 'hr' ? 'hr-HR' : 'en-US';
  const dateFnsLocale = locale === 'hr' ? { locale: hrLocale } : undefined;

  const current = useMemo(
    () =>
      (assignments ?? []).find((a) => a.status === 'active') ??
      (assignments ?? []).find((a) => a.status === 'pending_selection') ??
      null,
    [assignments],
  );
  const past = useMemo(() => (assignments ?? []).filter((a) => !isCurrent(a)), [assignments]);

  // Which assignment the calendar shows: the current one, or a past one opened read-only.
  const [viewingId, setViewingId] = useState<string | null>(null);
  const viewing = useMemo(
    () => (assignments ?? []).find((a) => a.id === viewingId) ?? current,
    [assignments, viewingId, current],
  );
  const readOnly = !!viewing && !isCurrent(viewing);
  const [pastOpen, setPastOpen] = useState(false);

  // ── calendar data for the viewed assignment ──────────────────────────────
  const [rawSessions, setRawSessions] = useState<ScheduledSession[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [program, setProgram] = useState<Program | null>(null);
  const [routinesLoading, setRoutinesLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    if (!viewing) {
      setRawSessions([]);
      return;
    }
    // Waiting for a start date: no sessions yet, but the routines can already get targets.
    if (viewing.status === 'pending_selection') {
      setRawSessions([]);
    } else {
      setLoading(true);
      setLoadError(false);
      try {
        setRawSessions(await getAssignmentSessions(viewing.id, locale));
      } catch {
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    }

    // Routine details (titles, exercises, targets) load behind the grid.
    setRoutinesLoading(true);
    try {
      const program = await getProgram(viewing.program_id, locale);
      setProgram(program);
      const ids = [
        ...new Set(
          program.week_templates.flatMap((w) =>
            w.days.filter((d) => d.routine_id).map((d) => d.routine_id as string),
          ),
        ),
      ];
      const responses = await Promise.allSettled(ids.map((id) => getRoutine(id, locale)));
      setRoutines(
        responses.flatMap((r) => (r.status === 'fulfilled' && r.value.data ? [r.value.data] : [])),
      );
    } catch {
      setRoutines([]);
    } finally {
      setRoutinesLoading(false);
    }
  }, [viewing, locale]);

  useEffect(() => {
    load();
  }, [load]);

  const today = useMemo(() => getTodayInTimezone(viewing?.client_timezone ?? null), [viewing]);
  const sessions = useMemo(
    () => buildCalendarSessions(rawSessions, routines, today),
    [rawSessions, routines, today],
  );
  const sessionsByDate = useMemo(() => groupSessionsByDate(sessions), [sessions]);
  const upcoming = useMemo(() => getUpcomingSessions(sessions, today), [sessions, today]);
  const summary = useMemo(() => summarizeProgramWeek(sessions, today), [sessions, today]);

  const startISO = viewing?.start_date ? apiDateToInputDate(viewing.start_date) : null;
  const totalWeeks = viewing?.program_duration_weeks ?? 0;
  const week = startISO ? getProgramWeek(today, startISO) : null;
  const weekShown = week && totalWeeks ? Math.min(week, totalWeeks) : null;
  const firstDate = sessions.length ? sessions[0].scheduledDate : startISO;
  const lastDate = sessions.length ? sessions[sessions.length - 1].scheduledDate : null;
  const programTitle = viewing?.program_title || t('untitled_program');

  // 2024-01-01 is a Monday, so day N of that week is weekday N (Sunday is the 7th).
  const weekdayShort = (weekday: number) =>
    new Intl.DateTimeFormat(dateLocale, { weekday: 'short', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2024, 0, weekday === 0 ? 7 : weekday)),
    );
  const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString(dateLocale, opts);

  // ── session sheet ────────────────────────────────────────────────────────
  const [selected, setSelected] = useState<CalendarSession | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const openSession = useCallback((s: CalendarSession) => {
    setSelected(s);
    setSheetOpen(true);
  }, []);
  const selectedRoutine = useMemo(
    () => (selected ? (routines.find((r) => r.id === selected.routineId) ?? null) : null),
    [selected, routines],
  );
  const trainingMaxByRoutineExercise = useMemo(() => {
    const map = new Map<string, number>();
    for (const tm of viewing?.training_maxes ?? []) {
      map.set(`${tm.routine_id}:${tm.exercise_template_id}`, tm.load_in_grams);
    }
    return map;
  }, [viewing?.training_maxes]);
  const noRecords = useMemo(() => new Map<string, number>(), []);

  const handleReschedule = useCallback(
    async (sessionId: string, newDate: string) => {
      const updated = await rescheduleSession(sessionId, newDate, locale);
      setRawSessions((prev) => prev.map((s) => (s.id === sessionId ? updated : s)));
      setSheetOpen(false);
      toast.success(t('reschedule_success'));
    },
    [locale, t],
  );

  // ── check in (chat with a suggested message) ─────────────────────────────
  const [checkingIn, setCheckingIn] = useState<string | null>(null);
  const checkIn = useCallback(
    async (session: CalendarSession) => {
      setCheckingIn(session.id);
      try {
        const res = await createChat(locale, clientId);
        const draft = t('check_in_draft', {
          name: clientFirstName,
          routine: session.routineTitle || tCal('session'),
          day: fmt(session.scheduledDate, { weekday: 'short', day: 'numeric', month: 'short' }),
        });
        router.push(`/chat/${res.data.chat_id}?draft=${encodeURIComponent(draft)}`);
      } catch (error) {
        toast.error(getToastErrorMessage(error));
        setCheckingIn(null);
      }
    },
    // fmt only depends on dateLocale
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, clientId, clientFirstName, router, t, tCal, dateLocale],
  );

  // ── done session → its workout ───────────────────────────────────────────
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [workoutOpen, setWorkoutOpen] = useState(false);
  const [workoutLoading, setWorkoutLoading] = useState(false);
  const viewWorkout = useCallback(
    async (workoutId: string) => {
      setWorkoutLoading(true);
      try {
        const res = await getWorkout(workoutId, locale);
        setWorkout(res.data as Workout);
        setWorkoutOpen(true);
      } catch {
        toast.error(t('workout_load_error'));
      } finally {
        setWorkoutLoading(false);
      }
    },
    [locale, t],
  );

  // ── move a training day ──────────────────────────────────────────────────
  const [moveOpen, setMoveOpen] = useState(false);
  const routineTitles = useMemo(() => new Map(routines.map((r) => [r.id, r.title])), [routines]);
  const onMoved = useCallback(() => {
    onChanged();
    load();
  }, [onChanged, load]);

  // ── set targets ──────────────────────────────────────────────────────────
  const [targetsOpen, setTargetsOpen] = useState(false);
  const [targetsRoutineId, setTargetsRoutineId] = useState<string | null>(null);
  const openTargets = useCallback((routineId: string | null) => {
    setTargetsRoutineId(routineId);
    setSheetOpen(false);
    setTargetsOpen(true);
  }, []);
  const onTargetsSaved = useCallback(() => {
    onChanged();
    load();
  }, [onChanged, load]);

  // ── set a start date for a waiting program ───────────────────────────────
  const [startPickerOpen, setStartPickerOpen] = useState(false);
  const [startDate, setStartDate] = useState(() =>
    suggestStartDate(new Date().toLocaleDateString('en-CA')),
  );
  const [scheduling, setScheduling] = useState(false);
  const scheduleForClient = async () => {
    if (!current) return;
    setScheduling(true);
    try {
      await scheduleAssignment(
        current.id,
        {
          start_date: startDate,
          client_timezone:
            current.client_timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        locale,
      );
      toast.success(t('schedule_success'));
      setStartPickerOpen(false);
      onChanged();
    } catch (error) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setScheduling(false);
    }
  };

  // ─── render ──────────────────────────────────────────────────────────────
  if (assignments === null) return <CalendarSkeleton />;

  const pastList = past.length > 0 && (
    <section
      className="bg-card border border-border rounded-xl px-4"
      aria-label={t('past_programs')}
    >
      <button
        type="button"
        aria-expanded={pastOpen}
        onClick={() => setPastOpen((o) => !o)}
        className="w-full flex items-center gap-3 py-3.5 text-left"
      >
        <span className="text-sm font-medium">{t('past_programs')}</span>
        <span className="rounded-full bg-muted text-muted-foreground px-2 py-0.5 text-[11px] font-semibold tabular-nums">
          {past.length}
        </span>
        <span className="flex-1" />
        <ChevronDown
          className={cn(
            'size-4 text-muted-foreground transition-transform',
            pastOpen && 'rotate-180',
          )}
          aria-hidden
        />
      </button>
      {pastOpen && (
        <ul className="pb-3 space-y-1.5">
          {past.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => {
                  setViewingId(a.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={cn(
                  'w-full flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors',
                  viewing?.id === a.id
                    ? 'border-primary/40 bg-primary/5'
                    : 'border-border hover:bg-muted/50',
                )}
              >
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium truncate">
                    {a.program_title || t('untitled_program')}
                  </span>
                  {a.start_date && (
                    <span className="block text-xs text-muted-foreground">
                      {t('started_on', {
                        date: fmt(apiDateToInputDate(a.start_date), {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        }),
                      })}
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    'shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
                    a.status === 'cancelled'
                      ? 'bg-[var(--error-bg)] text-[var(--error)] border-[var(--error-border)]'
                      : 'bg-muted text-muted-foreground border-border',
                  )}
                >
                  {t(`status_${a.status}`)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  // No current program and not looking at a past one.
  if (!viewing) {
    return (
      <div className="space-y-4">
        <div className="bg-card border border-dashed border-border rounded-xl px-6 py-12 flex flex-col items-center text-center gap-3">
          <CalendarDays className="size-10 text-muted-foreground" aria-hidden />
          <p className="font-medium">{t('empty_title', { name: clientFirstName })}</p>
          <p className="text-sm text-muted-foreground max-w-sm">{t('empty_desc')}</p>
          <Button className="rounded-full mt-2" onClick={onAssign}>
            <Plus className="size-4" />
            {t('assign_program')}
          </Button>
        </div>
        {pastList}
      </div>
    );
  }

  const actionsMenu = !readOnly && (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="rounded-full size-10 shrink-0"
          aria-label={t('more_actions')}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {viewing.status === 'active' && (
          <DropdownMenuItem onSelect={() => setMoveOpen(true)} disabled={!program}>
            {t('move_day')}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={onAssign}>{t('replace_program')}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onSelect={() => onCancel(viewing.id, programTitle)}
        >
          {t('cancel_program')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="space-y-4">
      {readOnly && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3">
          <span className="text-sm flex-1 min-w-0">
            {t('viewing_past', { program: programTitle, status: t(`status_${viewing.status}`) })}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={() => setViewingId(null)}
          >
            {current ? t('back_to_current') : t('close_past')}
          </Button>
        </div>
      )}

      {/* ── program header ── */}
      <section
        aria-label={t('current_program')}
        className="bg-card border border-border rounded-xl shadow-sm p-5 flex flex-wrap items-center gap-5"
      >
        <div className="flex-1 min-w-[240px] space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--teal)]">
            {viewing.status === 'pending_selection'
              ? t('waiting_eyebrow')
              : readOnly
                ? t(`status_${viewing.status}`)
                : weekShown && week !== null && week <= totalWeeks
                  ? `${t('current_program')} · ${tCal('weekOf', { week: weekShown, total: totalWeeks })}`
                  : startISO && today < startISO
                    ? t('starts_on', { date: fmt(startISO, { day: 'numeric', month: 'short' }) })
                    : t('current_program')}
          </p>
          <h2 className="text-xl font-light tracking-tight">{programTitle}</h2>
          {viewing.status !== 'pending_selection' && weekShown && totalWeeks > 0 && (
            <div
              className="h-1.5 max-w-xs rounded-full bg-muted overflow-hidden"
              role="progressbar"
              aria-label={t('progress_label')}
              aria-valuemin={0}
              aria-valuemax={totalWeeks}
              aria-valuenow={weekShown}
            >
              <div
                className="h-full bg-[var(--teal)]"
                style={{ width: `${Math.round((weekShown / totalWeeks) * 100)}%` }}
              />
            </div>
          )}
          {firstDate && lastDate && (
            <p className="text-sm text-muted-foreground">
              {fmt(firstDate, { day: 'numeric', month: 'short' })} –{' '}
              {fmt(lastDate, { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          )}
        </div>

        {viewing.status !== 'pending_selection' && !readOnly && (
          <div className="flex flex-wrap gap-3">
            <div className="min-w-28 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
              <p className="text-xs text-muted-foreground">{t('this_week')}</p>
              <p className="font-mono text-xl tabular-nums">
                {summary.thisWeekDone} / {summary.thisWeekTotal}
              </p>
              <p className="text-xs text-muted-foreground">{t('done_label')}</p>
            </div>
            <div
              className={cn(
                'min-w-28 rounded-lg border px-3.5 py-2.5',
                summary.recentMissed.length > 0
                  ? 'border-[var(--error-border)] bg-[var(--error-bg)] text-[var(--error)]'
                  : 'border-border bg-muted/30',
              )}
            >
              <p
                className={cn(
                  'text-xs',
                  summary.recentMissed.length === 0 && 'text-muted-foreground',
                )}
              >
                {t('missed')}
              </p>
              <p className="font-mono text-xl tabular-nums">{summary.recentMissed.length}</p>
              <p
                className={cn(
                  'text-xs',
                  summary.recentMissed.length === 0 && 'text-muted-foreground',
                )}
              >
                {t('missed_window')}
              </p>
            </div>
            <div className="min-w-36 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
              <p className="text-xs text-muted-foreground">{t('next_session')}</p>
              {summary.next ? (
                <>
                  <p className="text-base">
                    {summary.next.routineTitle || tCal('session')}
                    {summary.next.scheduledDate === today && ` · ${tCal('today')}`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {fmt(summary.next.scheduledDate, {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    })}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground pt-1">{t('nothing_planned')}</p>
              )}
            </div>
          </div>
        )}

        {!readOnly && (
          <Button
            className="rounded-full shrink-0"
            onClick={() => openTargets(null)}
            disabled={routinesLoading || routines.length === 0}
          >
            <SlidersHorizontal className="size-4" />
            {t('set_targets')}
          </Button>
        )}
        {actionsMenu}
      </section>

      {/* ── waiting for a start date ── */}
      {viewing.status === 'pending_selection' ? (
        <section className="bg-card border border-border rounded-xl p-6 flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[240px] space-y-1">
            <p className="font-medium">{t('pending_title', { name: clientFirstName })}</p>
            <p className="text-sm text-muted-foreground">{t('pending_desc')}</p>
            {program && (
              <p className="text-sm text-muted-foreground pt-1">
                {[
                  t('pending_weeks', { count: program.duration_weeks }),
                  weekPattern(program)
                    .filter((d) => d.routineId)
                    .map((d) =>
                      `${weekdayShort(d.weekday)} ${routines.find((r) => r.id === d.routineId)?.title ?? ''}`.trim(),
                    )
                    .join(', '),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>
          <Popover open={startPickerOpen} onOpenChange={setStartPickerOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="rounded-full">
                <CalendarIcon className="size-4" />
                {t('set_start_for_them')}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                locale={locale === 'hr' ? hrDayPickerLocale : undefined}
                selected={new Date(`${startDate}T00:00:00`)}
                onSelect={(date) => date && setStartDate(format(date, 'yyyy-MM-dd'))}
                disabled={{
                  before: new Date(`${new Date().toLocaleDateString('en-CA')}T00:00:00`),
                }}
                autoFocus
              />
              <div className="flex items-center justify-between gap-3 border-t border-border p-3">
                <span className="text-sm">
                  {format(
                    new Date(`${startDate}T00:00:00`),
                    datePattern('weekdayDayMonth', locale),
                    dateFnsLocale,
                  )}
                </span>
                <Button
                  size="sm"
                  className="rounded-full"
                  onClick={scheduleForClient}
                  disabled={scheduling}
                >
                  {scheduling && <Loader2 className="size-4 animate-spin" />}
                  {t('start_program')}
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </section>
      ) : loading ? (
        <CalendarSkeleton />
      ) : loadError ? (
        <div className="bg-card border border-border rounded-xl py-14 flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-muted-foreground">{t('load_error')}</p>
          <Button variant="outline" size="sm" className="rounded-full" onClick={load}>
            {tCal('retry')}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-4 items-start">
          <div className="space-y-3">
            <CalendarGrid
              key={viewing.id}
              sessionsByDate={sessionsByDate}
              today={today}
              onSessionClick={openSession}
              initialDate={readOnly ? (lastDate ?? undefined) : undefined}
            />
            <Legend />
          </div>

          <div className="space-y-4">
            {!readOnly && summary.recentMissed.length > 0 && (
              <section
                aria-label={t('needs_attention')}
                className="bg-card border border-border rounded-xl p-4 space-y-2.5"
              >
                <h3 className="text-[13px] font-semibold tracking-wide">{t('needs_attention')}</h3>
                {summary.recentMissed.slice(0, 4).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-3 rounded-lg bg-[var(--error-bg)] px-3 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => openSession(s)}
                      className="flex-1 min-w-0 text-left text-[var(--error)]"
                    >
                      <span className="block text-sm font-medium truncate">
                        {s.routineTitle || tCal('session')} ·{' '}
                        {fmt(s.scheduledDate, { weekday: 'short', day: 'numeric', month: 'short' })}
                      </span>
                      <span className="block text-xs">{t('missed_row_hint')}</span>
                    </button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full shrink-0 bg-background"
                      onClick={() => checkIn(s)}
                      disabled={checkingIn !== null}
                    >
                      {checkingIn === s.id && <Loader2 className="size-3.5 animate-spin" />}
                      {t('check_in')}
                    </Button>
                  </div>
                ))}
              </section>
            )}
            {!readOnly && <UpcomingPanel sessions={upcoming.slice(0, 6)} onOpen={openSession} />}
          </div>
        </div>
      )}

      {pastList}

      <SessionSheet
        takenDates={sessions.filter((s) => s.status !== 'done').map((s) => s.scheduledDate)}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        session={selected}
        routine={selectedRoutine}
        routinesLoading={routinesLoading}
        today={today}
        onReschedule={readOnly ? undefined : handleReschedule}
        estimated1RMByExercise={noRecords}
        trainingMaxByRoutineExercise={trainingMaxByRoutineExercise}
        banner={
          selected?.status === 'missed' && !readOnly ? (
            <p className="rounded-lg bg-[var(--error-bg)] px-3 py-2.5 text-sm text-[var(--error)]">
              {t('missed_banner', { name: clientFirstName })}
            </p>
          ) : null
        }
        actions={
          selected && selected.status !== 'done' && !readOnly ? (
            <>
              {selected.status === 'missed' && (
                <Button
                  size="sm"
                  className="rounded-full"
                  onClick={() => checkIn(selected)}
                  disabled={checkingIn !== null}
                >
                  <MessageSquare className="size-4" />
                  {t('message_client', { name: clientFirstName })}
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => openTargets(selected.routineId)}
                disabled={!selectedRoutine}
              >
                <SlidersHorizontal className="size-4" />
                {t('edit_targets')}
              </Button>
            </>
          ) : selected?.status === 'done' && selected.completedWorkoutId ? (
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              onClick={() =>
                selected.completedWorkoutId && viewWorkout(selected.completedWorkoutId)
              }
              disabled={workoutLoading}
            >
              {workoutLoading && <Loader2 className="size-4 animate-spin" />}
              {t('view_workout')}
            </Button>
          ) : null
        }
      />

      {!readOnly && program && viewing.status === 'active' && (
        <MoveDayDialog
          open={moveOpen}
          onOpenChange={setMoveOpen}
          assignmentId={viewing.id}
          program={program}
          overrides={viewing.weekday_overrides}
          sessions={sessions}
          routineTitles={routineTitles}
          today={today}
          locale={locale}
          clientFirstName={clientFirstName}
          onMoved={onMoved}
        />
      )}

      {!readOnly && (
        <TargetsSheet
          pending={viewing.status === 'pending_selection'}
          open={targetsOpen}
          onOpenChange={setTargetsOpen}
          clientId={clientId}
          clientFirstName={clientFirstName}
          programTitle={programTitle}
          assignmentId={viewing.id}
          routines={routines}
          trainingMaxes={viewing.training_maxes ?? []}
          sessions={sessions}
          today={today}
          initialRoutineId={targetsRoutineId}
          locale={locale}
          onSaved={onTargetsSaved}
        />
      )}

      <WorkoutDetailDialog
        workout={workout}
        open={workoutOpen}
        onOpenChange={setWorkoutOpen}
        locale={locale}
      />
    </div>
  );
}

function Legend() {
  const t = useTranslations('Calendar');
  const items: { label: string; swatch: string }[] = [
    { label: t('status.done'), swatch: 'rounded-full bg-[var(--teal)]' },
    { label: t('status.planned'), swatch: 'rounded-full bg-[var(--ocean)]' },
    { label: t('status.missed'), swatch: 'rounded-full bg-[var(--error)]' },
    { label: t('today'), swatch: 'rounded-[3px] border-2 border-[var(--ocean)]' },
  ];
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 px-1 text-xs text-muted-foreground">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5">
          <span className={cn('size-2.5', i.swatch)} aria-hidden />
          {i.label}
        </span>
      ))}
    </div>
  );
}
