'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Infinity as InfinityIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { formatDate, inputDateToApiDate } from '@/lib/date-utils';
import { CONTRACT_DURATIONS, type ContractDuration, durationEndIso } from '@/lib/contract-duration';

const SUMMARY_DATE_FMT: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
};

interface ContractDurationPickerProps {
  value: ContractDuration;
  onChange: (value: ContractDuration) => void;
  customEndDate: string;
  onCustomEndDateChange: (value: string) => void;
  /** YYYY-MM-DD the duration is counted from (usually today). */
  startDate: string;
  /** Earliest pickable custom end date (YYYY-MM-DD). Defaults to startDate. */
  minEndDate?: string;
  /** Which preset chips to show; all by default. */
  options?: readonly ContractDuration[];
  label?: string;
  id?: string;
}

/**
 * Picks a contract length without date pickers: Ongoing (no end), a few
 * month presets, or a custom end date. Shows when the contract ends.
 */
export function ContractDurationPicker({
  value,
  onChange,
  customEndDate,
  onCustomEndDateChange,
  startDate,
  minEndDate,
  options = CONTRACT_DURATIONS,
  label,
  id = 'contract-duration',
}: ContractDurationPickerProps) {
  const t = useTranslations('ContractDuration');
  const locale = useLocale();
  const endIso = durationEndIso(value, startDate, customEndDate);

  return (
    <div className="space-y-2">
      <Label id={`${id}-label`}>{label ?? t('label')}</Label>
      <div role="radiogroup" aria-labelledby={`${id}-label`} className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option === value;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option)}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-normal transition-colors',
                'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                selected
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border/60 bg-card text-muted-foreground hover:bg-secondary/40 hover:text-foreground',
              )}
            >
              {option === 'ongoing' && <InfinityIcon className="h-4 w-4" />}
              {option === 'ongoing'
                ? t('ongoing')
                : option === 'custom'
                  ? t('custom')
                  : t('months', { count: Number(option) })}
            </button>
          );
        })}
      </div>

      {value === 'custom' && (
        <div className="space-y-1.5 pt-1">
          <Label htmlFor={`${id}-end`} className="text-xs text-muted-foreground">
            {t('end_date')}
          </Label>
          <Input
            id={`${id}-end`}
            type="date"
            value={customEndDate}
            min={minEndDate ?? startDate}
            onChange={(e) => onCustomEndDateChange(e.target.value)}
          />
        </div>
      )}

      <p className="text-xs text-muted-foreground" aria-live="polite">
        {value === 'ongoing'
          ? t('ongoing_hint')
          : endIso
            ? t('ends_on', {
                date: formatDate(inputDateToApiDate(endIso), locale, SUMMARY_DATE_FMT),
              })
            : t('pick_end_date')}
      </p>
    </div>
  );
}
