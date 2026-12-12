'use client';

import { useEffect, useState, useMemo } from 'react';
import { format, subMonths } from 'date-fns';
import { datePattern } from '@/lib/date-utils';
import { hr as hrLocale } from 'date-fns/locale';
import { hr } from 'react-day-picker/locale';
import { DateRange } from 'react-day-picker';
import { CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';

interface DateRangeFilterProps {
  locale: string;
  label: string;
  clearLabel: string;
  applyLabel: string;
  onApply: (dateFrom?: string, dateTo?: string) => void;
  resetKey?: string;
}

function formatDateParam(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function DateRangeFilter({
  locale,
  label,
  clearLabel,
  applyLabel,
  onApply,
  resetKey,
}: DateRangeFilterProps) {
  const isMobile = useIsMobile();
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [appliedRange, setAppliedRange] = useState<DateRange | undefined>();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => subMonths(new Date(), 1));

  const today = useMemo(() => new Date(), []);
  const dateFnsLocale = locale === 'hr' ? { locale: hrLocale } : undefined;
  const hasAppliedFilter = appliedRange?.from != null;

  useEffect(() => {
    setDateRange(undefined);
    setAppliedRange(undefined);
  }, [resetKey]);

  const triggerLabel = appliedRange?.from
    ? appliedRange.to
      ? `${format(appliedRange.from, datePattern('dayMonthYear', locale), dateFnsLocale)} - ${format(appliedRange.to, datePattern('dayMonthYear', locale), dateFnsLocale)}`
      : format(appliedRange.from, datePattern('dayMonthYear', locale), dateFnsLocale)
    : label;

  const handleApply = () => {
    setAppliedRange(dateRange);
    setCalendarOpen(false);
    onApply(
      dateRange?.from ? formatDateParam(dateRange.from) : undefined,
      dateRange?.to ? formatDateParam(dateRange.to) : undefined,
    );
  };

  const handleClear = () => {
    setDateRange(undefined);
    setAppliedRange(undefined);
    setCalendarOpen(false);
    onApply(undefined, undefined);
  };

  return (
    <Popover
      open={calendarOpen}
      onOpenChange={(open) => {
        if (open) setCalendarMonth(isMobile ? new Date() : subMonths(new Date(), 1));
        setCalendarOpen(open);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            'justify-start text-left font-normal shrink-0',
            !hasAppliedFilter && 'text-muted-foreground',
          )}
        >
          <CalendarIcon className="size-4" />
          <span className="truncate">{triggerLabel}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="end">
        <Calendar
          mode="range"
          locale={locale === 'hr' ? hr : undefined}
          month={calendarMonth}
          onMonthChange={setCalendarMonth}
          endMonth={today}
          selected={dateRange}
          onSelect={setDateRange}
          numberOfMonths={isMobile ? 1 : 2}
          showOutsideDays={false}
          disabled={{ after: today }}
        />
        <div className="flex items-center justify-end gap-2 border-t p-3">
          <Button variant="ghost" size="sm" onClick={handleClear}>
            {clearLabel}
          </Button>
          <Button size="sm" onClick={handleApply} disabled={!dateRange?.from}>
            {applyLabel}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
