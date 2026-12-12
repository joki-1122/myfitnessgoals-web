'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { CalendarDays, ChevronRight } from 'lucide-react';
import {
  getProgram,
  getProgramAssignments,
  getScheduledSessions,
  getSyncRoutines,
} from '@/lib/services';
import {
  apiDateToInputDate,
  buildCalendarSessions,
  getProgramWeek,
  getTodayInTimezone,
} from '@/lib/calendar-utils';
import { pickTodayCard } from '@/lib/today-card';
import type { Program, ProgramAssignment, ScheduledSession } from '@/models/program';
import type { Routine } from '@/models/routine';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface TodayCardProps {
  /** Whether the client has an active contract with a coach. */
  hasCoach: boolean;
}

const CALENDAR = '/client/calendar';

/**
 * Top of the client dashboard: today's session, else the next one, else "pick your start
 * date", else "your coach is preparing your plan". Renders nothing when none applies or
 * the calendar can't be loaded, since the dashboard works without it.
 */
export function TodayCard({ hasCoach }: TodayCardProps) {
  const t = useTranslations('TodayCard');
  const locale = useLocale();
  const dateLocale = locale === 'hr' ? 'hr-HR' : 'en-US';

  const [loaded, setLoaded] = useState(false);
  const [assignment, setAssignment] = useState<ProgramAssignment | null>(null);
  const [sessions, setSessions] = useState<ScheduledSession[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [program, setProgram] = useState<Program | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [assignments, allSessions] = await Promise.all([
          getProgramAssignments(locale),
          getScheduledSessions(locale),
        ]);
        const current =
          assignments.find((a) => a.status === 'active') ??
          assignments.find((a) => a.status === 'pending_selection') ??
          null;
        if (cancelled) return;
        setAssignment(current);
        if (current) {
          setSessions(allSessions.filter((s) => s.assignment_id === current.id));
          const [prog, routineList] = await Promise.all([
            getProgram(current.program_id, locale).catch(() => null),
            getSyncRoutines(locale).catch(() => [] as Routine[]),
          ]);
          if (cancelled) return;
          setProgram(prog);
          setRoutines(routineList);
        }
      } catch {
        // Leave the card out; the rest of the dashboard still works.
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const today = getTodayInTimezone(
    assignment?.client_timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
  );

  const card = useMemo(
    () =>
      pickTodayCard({
        status: assignment?.status ?? null,
        sessions: buildCalendarSessions(sessions, routines, today),
        today,
        hasCoach,
      }),
    [assignment, sessions, routines, today, hasCoach],
  );

  if (!loaded) return <Skeleton className="h-[148px] w-full rounded-xl" />;

  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(dateLocale, {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }).format(new Date(`${iso}T00:00:00Z`));

  const exerciseCount = (routineId: string) =>
    routines.find((r) => r.id === routineId)?.exercises.length ?? 0;

  const eyebrow = 'text-xs font-semibold uppercase tracking-wider';
  const title = 'text-[28px] font-light leading-tight tracking-tight truncate';

  switch (card.kind) {
    case 'today': {
      const week =
        program && assignment?.start_date
          ? getProgramWeek(today, apiDateToInputDate(assignment.start_date))
          : null;
      const count = exerciseCount(card.session.routineId);
      return (
        <section
          aria-label={t('todayAria')}
          className="rounded-xl bg-[var(--ocean)] text-primary-foreground p-5 md:p-6 flex flex-wrap items-center gap-5"
        >
          <div className="flex-1 min-w-[220px] space-y-1.5">
            <p className={`${eyebrow} text-primary-foreground/70`}>
              {week && program
                ? t('todayWeek', { week, total: program.duration_weeks })
                : t('today')}
            </p>
            <p className={title} style={{ fontFamily: 'var(--font-display)' }}>
              {card.session.routineTitle || t('session')}
            </p>
            <p className="text-sm text-primary-foreground/85">
              {count > 0 && t('exercises', { count })}
              {card.missed > 0 && (
                <>
                  {count > 0 && ' · '}
                  <Link href={CALENDAR} className="underline underline-offset-4">
                    {t('missedToCatchUp', { count: card.missed })}
                  </Link>
                </>
              )}
            </p>
          </div>
          <Button
            asChild
            className="rounded-full h-11 px-5 bg-[var(--teal)] text-[var(--on-teal-accent)] hover:bg-[var(--teal)]/90"
          >
            <Link href={CALENDAR}>
              {t('openCalendar')}
              <ChevronRight className="size-4" />
            </Link>
          </Button>
        </section>
      );
    }
    case 'next': {
      const count = exerciseCount(card.session.routineId);
      return (
        <section
          aria-label={t('nextAria')}
          className="rounded-xl bg-card border border-border p-5 md:p-6 flex flex-wrap items-center gap-5"
        >
          <div className="flex-1 min-w-[220px] space-y-1.5">
            <p className={`${eyebrow} text-[var(--teal)]`}>{t('restNextUp')}</p>
            <p className={title} style={{ fontFamily: 'var(--font-display)' }}>
              {card.session.routineTitle || t('session')}
            </p>
            <p className="text-sm text-muted-foreground">
              {fmtDate(card.session.scheduledDate)}
              {count > 0 && ` · ${t('exercises', { count })}`}
            </p>
            {card.missed > 0 && (
              <Link
                href={CALENDAR}
                className="inline-block text-xs text-[var(--error)] underline-offset-4 hover:underline"
              >
                {t('missedToCatchUp', { count: card.missed })}
              </Link>
            )}
          </div>
          <Button asChild variant="outline" className="rounded-full h-11 px-5">
            <Link href={CALENDAR}>
              <CalendarDays className="size-4" />
              {t('openCalendar')}
            </Link>
          </Button>
        </section>
      );
    }
    case 'pending':
      return (
        <section
          aria-label={t('pendingAria')}
          className="rounded-xl bg-[var(--teal-subdued)] border border-[var(--teal-border)] p-5 md:p-6 flex flex-wrap items-center gap-5"
        >
          <div className="flex-1 min-w-[220px] space-y-1.5">
            <p className={`${eyebrow} text-[var(--on-teal)]`}>{t('pendingEyebrow')}</p>
            <p className={title} style={{ fontFamily: 'var(--font-display)' }}>
              {program?.title ?? t('newProgram')}
            </p>
            <p className="text-sm text-foreground">
              {program
                ? t('pendingDesc', { weeks: program.duration_weeks })
                : t('pendingDescNoProgram')}
            </p>
          </div>
          <Button asChild className="rounded-full h-11 px-5">
            <Link href={CALENDAR}>{t('pickStartDate')}</Link>
          </Button>
        </section>
      );
    case 'preparing':
      return (
        <section
          aria-label={t('preparingAria')}
          className="rounded-xl bg-card border border-dashed border-border p-5 md:p-6 space-y-1.5"
        >
          <p className={`${eyebrow} text-muted-foreground`}>{t('yourPlan')}</p>
          <p className="text-xl font-light">{t('preparingTitle')}</p>
          <p className="text-sm text-muted-foreground">{t('preparingDesc')}</p>
        </section>
      );
    default:
      return null;
  }
}
