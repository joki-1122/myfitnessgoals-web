'use client';

import { useTranslations, useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import type { CalendarSession } from '@/models/program';

interface UpcomingPanelProps {
  sessions: CalendarSession[];
  onOpen: (session: CalendarSession) => void;
}

export function UpcomingPanel({ sessions, onOpen }: UpcomingPanelProps) {
  const t = useTranslations('Calendar');

  return (
    <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
      <h3 className="text-[13px] font-semibold tracking-wide mb-3">{t('comingUp')}</h3>
      {sessions.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">{t('noUpcoming')}</p>
      ) : (
        <div className="space-y-2">
          {sessions.map((session) => (
            <SessionRow key={session.id} session={session} onOpen={onOpen} />
          ))}
        </div>
      )}
    </div>
  );
}

function SessionRow({
  session,
  onOpen,
}: {
  session: CalendarSession;
  onOpen: (s: CalendarSession) => void;
}) {
  const t = useTranslations('Calendar');
  const locale = useLocale();
  const dateLocale = locale === 'hr' ? 'hr-HR' : 'en-US';
  const dateObj = new Date(session.scheduledDate + 'T00:00:00');
  const dayNum = dateObj.getDate();
  const monthStr = dateObj.toLocaleDateString(dateLocale, { month: 'short' });
  const dayName = dateObj.toLocaleDateString(dateLocale, { weekday: 'long' });
  const isPlanned = session.status === 'planned';

  return (
    <button
      onClick={() => onOpen(session)}
      className={cn(
        'w-full flex gap-3 p-3 rounded-xl border transition-colors text-left',
        session.status === 'done'
          ? 'border-[var(--teal-border)] bg-[var(--teal-subdued)] hover:brightness-95'
          : 'border-border bg-card hover:bg-muted/50',
      )}
      aria-label={`${session.scheduledDate}: ${session.routineTitle}, ${t(`status.${session.status}`)}`}
    >
      <div
        className={cn(
          'flex-none w-11 rounded-lg py-1.5 text-center',
          isPlanned ? 'bg-primary text-primary-foreground' : 'bg-muted',
        )}
      >
        <div className="font-serif text-[19px] leading-none">{dayNum}</div>
        <div
          className={cn(
            'text-[10px] font-semibold uppercase tracking-wide',
            isPlanned ? 'text-primary-foreground/80' : 'text-muted-foreground',
          )}
        >
          {monthStr}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13.5px] font-semibold leading-snug truncate">{session.routineTitle}</p>
        <p className="text-xs text-muted-foreground">{dayName}</p>
      </div>
    </button>
  );
}
