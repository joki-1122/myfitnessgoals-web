'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { CalendarSession } from '@/models/program';
import { Button } from '@/components/ui/button';

interface CatchUpPanelProps {
  /** Missed sessions, any order; shown newest first. */
  sessions: CalendarSession[];
  onDoNow: (session: CalendarSession) => void;
  onMove: (session: CalendarSession) => void;
}

/** Missed sessions stay doable: do one now (log it) or move it to a free day. */
export function CatchUpPanel({ sessions, onDoNow, onMove }: CatchUpPanelProps) {
  const t = useTranslations('Calendar');
  const locale = useLocale();
  if (sessions.length === 0) return null;

  const fmt = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Intl.DateTimeFormat(locale === 'hr' ? 'hr-HR' : 'en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(y, m - 1, d)));
  };

  const newestFirst = [...sessions].sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate));

  return (
    <section
      aria-label={t('catchUpTitle')}
      className="bg-card border border-[var(--error-border)] rounded-xl p-4 shadow-sm space-y-2.5"
    >
      <h3 className="text-[13px] font-semibold tracking-wide">{t('catchUpTitle')}</h3>
      <p className="text-xs text-muted-foreground">{t('catchUpDesc')}</p>
      <ul className="space-y-2">
        {newestFirst.slice(0, 5).map((s) => (
          <li
            key={s.id}
            className="flex flex-wrap items-center gap-2 rounded-lg bg-[var(--error-bg)] px-3 py-2.5"
          >
            <span className="flex-1 min-w-[120px] text-[var(--error)]">
              <span className="block text-sm font-medium truncate">
                {s.routineTitle || t('session')}
              </span>
              <span className="block text-xs">{fmt(s.scheduledDate)}</span>
            </span>
            <Button size="sm" className="rounded-full" onClick={() => onDoNow(s)}>
              {t('catchUpDoNow')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full bg-background"
              onClick={() => onMove(s)}
            >
              {t('catchUpMove')}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
