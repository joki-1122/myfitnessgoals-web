'use client';

import { useLocale, useTranslations } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import type { CalendarSession } from '@/models/program';
import { cn } from '@/lib/utils';
import { spokenDate } from '@/lib/calendar-utils';

interface NextUpBannerProps {
  session: CalendarSession | null;
  today: string; // YYYY-MM-DD
  onOpen: (session: CalendarSession) => void;
}

export function NextUpBanner({ session, today, onOpen }: NextUpBannerProps) {
  const t = useTranslations('Calendar');
  const locale = useLocale();
  const dateLocale = locale === 'hr' ? 'hr-HR' : 'en-US';

  if (!session) return null;

  const isToday = session.scheduledDate === today;
  const label = isToday ? t('today') : t('nextUp');
  const [y, m, d] = session.scheduledDate.split('-').map(Number);
  const shortDate = new Intl.DateTimeFormat(dateLocale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));

  return (
    <button
      onClick={() => onOpen(session)}
      className={cn(
        'w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-left',
        'transition-all duration-200 hover:brightness-95',
        'bg-[var(--ocean-subdued)] border border-[var(--ocean-border)]',
      )}
      aria-label={
        isToday
          ? `${label}: ${session.routineTitle}`
          : `${label}: ${session.routineTitle}, ${spokenDate(session.scheduledDate, dateLocale)}`
      }
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-xs font-semibold text-[var(--ocean-press)] uppercase tracking-wide flex-none">
          {label}
        </span>
        <span className="text-sm font-medium text-[var(--ocean-press)] truncate">
          {session.routineTitle}
        </span>
        {!isToday && (
          <span className="text-sm text-[var(--ocean-press)]/80 tabular-nums flex-none">
            · {shortDate}
          </span>
        )}
      </div>
      <ChevronRight className="w-4 h-4 text-[var(--ocean)] flex-none" />
    </button>
  );
}
