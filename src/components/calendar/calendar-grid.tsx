'use client';

import { useState, useMemo } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CalendarSession } from '@/models/program';
import { getCalendarGridDates, formatISO, spokenDate } from '@/lib/calendar-utils';

interface CalendarGridProps {
  sessionsByDate: Map<string, CalendarSession[]>;
  today: string; // YYYY-MM-DD
  onSessionClick: (session: CalendarSession) => void;
  /** Month to open on (YYYY-MM-DD within it). Defaults to today's month. */
  initialDate?: string;
}

const STATUS_CELL: Record<string, string> = {
  done: 'bg-[var(--teal-subdued)] border-[var(--teal-border)]',
  planned: 'bg-[var(--ocean-subdued)] border-[var(--ocean-border)]',
  missed: 'bg-[var(--error-bg)] border-[var(--error-border)]',
};

const STATUS_TAG: Record<string, string> = {
  done: 'text-[var(--on-teal)]',
  planned: 'text-[var(--ocean-press)]',
  missed: 'text-[var(--error)]',
};

const STATUS_DOT: Record<string, string> = {
  done: 'bg-[var(--teal)]',
  planned: 'bg-[var(--ocean)]',
  missed: 'bg-[var(--error)]',
};

export function CalendarGrid({
  sessionsByDate,
  today,
  onSessionClick,
  initialDate,
}: CalendarGridProps) {
  const t = useTranslations('Calendar');
  const locale = useLocale();
  const dateLocale = locale === 'hr' ? 'hr-HR' : 'en-US';

  const todayDate = new Date((initialDate ?? today) + 'T00:00:00');
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth() + 1); // 1-indexed
  const [viewMode, setViewMode] = useState<'month' | 'list'>('month');

  // Generate Mon-Sun day labels from locale — 2024-01-01 is a known Monday
  const dow = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(dateLocale, { weekday: 'short' });
    const base = new Date(2024, 0, 1);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(d.getDate() + i);
      return fmt.format(d);
    });
  }, [dateLocale]);

  const monthLabel = useMemo(
    () =>
      new Date(viewYear, viewMonth - 1, 1).toLocaleDateString(dateLocale, {
        month: 'long',
        year: 'numeric',
      }),
    [viewYear, viewMonth, dateLocale],
  );

  const gridDates = useMemo(() => getCalendarGridDates(viewYear, viewMonth), [viewYear, viewMonth]);

  function prevMonth() {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else setViewMonth((m) => m - 1);
  }

  function nextMonth() {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else setViewMonth((m) => m + 1);
  }

  // List view: all sessions across all dates sorted by date
  const allSessions = useMemo(() => {
    const all: { date: string; sessions: CalendarSession[] }[] = [];
    sessionsByDate.forEach((sessions, date) => all.push({ date, sessions }));
    return all.sort((a, b) => a.date.localeCompare(b.date));
  }, [sessionsByDate]);

  return (
    <div className="bg-card border border-border rounded-xl p-4 shadow-sm space-y-3">
      {/* Header: month + mode toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <button
            onClick={prevMonth}
            className="w-8 h-8 rounded-full border border-border bg-background flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
            aria-label={t('prevMonth')}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-serif text-lg px-2">{monthLabel}</span>
          <button
            onClick={nextMonth}
            className="w-8 h-8 rounded-full border border-border bg-background flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
            aria-label={t('nextMonth')}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="flex bg-muted rounded-full p-0.5 text-xs font-semibold">
          <button
            onClick={() => setViewMode('month')}
            aria-pressed={viewMode === 'month'}
            className={cn(
              'px-3 py-1 rounded-full transition-colors',
              viewMode === 'month' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground',
            )}
          >
            {t('monthView')}
          </button>
          <button
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            className={cn(
              'px-3 py-1 rounded-full transition-colors',
              viewMode === 'list' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground',
            )}
          >
            {t('listView')}
          </button>
        </div>
      </div>

      {viewMode === 'month' ? (
        <>
          {/* Day-of-week row */}
          <div className="grid grid-cols-7 gap-1.5">
            {dow.map((d) => (
              <div
                key={d}
                className="text-[11px] font-semibold text-muted-foreground text-center tracking-wide"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {gridDates.map((date) => {
              const iso = formatISO(date);
              const isCurrentMonth = date.getMonth() + 1 === viewMonth;
              const isToday = iso === today;
              const daySessions = sessionsByDate.get(iso) ?? [];
              const primary = daySessions[0] ?? null;
              const overflow = daySessions.length - 1;

              return (
                <DayCell
                  key={iso}
                  iso={iso}
                  dayNumber={date.getDate()}
                  isCurrentMonth={isCurrentMonth}
                  isToday={isToday}
                  session={primary}
                  overflow={overflow}
                  onSessionClick={onSessionClick}
                  dateLocale={dateLocale}
                  t={t}
                />
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-3 pt-1">
            {(['done', 'planned', 'missed'] as const).map((s) => (
              <div key={s} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className={cn('w-2 h-2 rounded-full flex-none', STATUS_DOT[s])} />
                {t(`status.${s}`)}
              </div>
            ))}
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="w-2 h-2 rounded-full flex-none bg-border" />
              {t('restDay')}
            </div>
          </div>
        </>
      ) : (
        /* List view */
        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {allSessions.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">{t('noSessions')}</p>
          ) : (
            allSessions.map(({ date, sessions }) =>
              sessions.map((session) => (
                <ListRow
                  key={session.id}
                  date={date}
                  session={session}
                  onOpen={onSessionClick}
                  dateLocale={dateLocale}
                />
              )),
            )
          )}
        </div>
      )}
    </div>
  );
}

interface DayCellProps {
  iso: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  session: CalendarSession | null;
  overflow: number;
  onSessionClick: (s: CalendarSession) => void;
  dateLocale: string;
  t: ReturnType<typeof useTranslations>;
}

function DayCell({
  iso,
  dayNumber,
  isCurrentMonth,
  isToday,
  session,
  overflow,
  onSessionClick,
  dateLocale,
  t,
}: DayCellProps) {
  const status = session?.status ?? null;

  // Only session days are interactive; a plain day cell is read by its number.
  const ariaLabel = session
    ? [
        spokenDate(iso, dateLocale),
        isToday ? t('today') : null,
        session.routineTitle || null,
        t(`status.${session.status}`),
      ]
        .filter(Boolean)
        .join(', ')
    : undefined;

  return (
    <div
      role={session ? 'button' : undefined}
      tabIndex={session ? 0 : undefined}
      aria-label={ariaLabel}
      onClick={() => session && onSessionClick(session)}
      onKeyDown={(e) => e.key === 'Enter' && session && onSessionClick(session)}
      className={cn(
        'rounded-xl border p-2 flex flex-col min-w-0 overflow-hidden',
        'transition-colors duration-150',
        !isCurrentMonth && 'bg-muted/30 border-border/50',
        isCurrentMonth && !status && 'bg-card border-border',
        status && STATUS_CELL[status],
        isToday && 'ring-2 ring-primary border-transparent z-[1]',
        session && 'cursor-pointer hover:brightness-95',
      )}
      style={{ aspectRatio: '1/0.92' }}
    >
      <span
        className={cn(
          'text-[13px] font-semibold',
          !isCurrentMonth && 'text-muted-foreground/50 font-normal',
          isCurrentMonth && !status && 'text-muted-foreground',
          isToday && 'text-primary',
          status === 'done' && 'text-[var(--on-teal)]',
          status === 'planned' && 'text-[var(--ocean-press)]',
          status === 'missed' && 'text-[var(--error)]',
        )}
      >
        {dayNumber}
      </span>
      {session && (
        <div className="mt-auto">
          <span
            className={cn(
              'flex items-center gap-1 text-[10.5px] font-semibold leading-tight',
              STATUS_TAG[session.status],
            )}
          >
            <span
              className={cn('w-[7px] h-[7px] rounded-full flex-none', STATUS_DOT[session.status])}
              aria-hidden
            />
            <span className="truncate">
              {session.routineTitle || t(`status.${session.status}`)}
            </span>
          </span>
          {overflow > 0 && (
            <span className="text-[10px] text-muted-foreground mt-0.5 block">+{overflow}</span>
          )}
        </div>
      )}
    </div>
  );
}

function ListRow({
  date,
  session,
  onOpen,
  dateLocale,
}: {
  date: string;
  session: CalendarSession;
  onOpen: (s: CalendarSession) => void;
  dateLocale: string;
}) {
  const t = useTranslations('Calendar');
  const dateObj = new Date(date + 'T00:00:00');
  const dayNum = dateObj.getDate();
  const monthStr = dateObj.toLocaleDateString(dateLocale, { month: 'short' });

  return (
    <button
      onClick={() => onOpen(session)}
      className="w-full flex items-center gap-3 p-2.5 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-left"
      aria-label={[
        spokenDate(date, dateLocale),
        session.routineTitle,
        t(`status.${session.status}`),
      ]
        .filter(Boolean)
        .join(', ')}
    >
      <div className="flex-none w-11 text-center bg-muted rounded-lg py-1.5">
        <div className="font-serif text-base leading-none">{dayNum}</div>
        <div className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">
          {monthStr}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{session.routineTitle}</p>
        <div className="flex items-center gap-1 mt-0.5">
          <span
            className={cn('w-1.5 h-1.5 rounded-full flex-none', STATUS_DOT[session.status])}
            aria-hidden
          />
          <span className="text-xs text-muted-foreground capitalize">
            {t(`status.${session.status}`)}
          </span>
        </div>
      </div>
    </button>
  );
}
