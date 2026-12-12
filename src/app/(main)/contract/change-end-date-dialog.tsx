'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ContractDurationPicker } from '@/components/contract-duration-picker';
import { changeContractEndDate } from '@/lib/services';
import { getToastErrorMessage } from '@/lib/errorHandler';
import { apiDateToInputDate, inputDateToApiDate } from '@/lib/date-utils';
import {
  type ContractDuration,
  durationEndIso,
  isOngoingContract,
  todayIso,
} from '@/lib/contract-duration';

/** The fields of a contract this dialog needs. */
export type EndDateContract = {
  id: string;
  start_date: string;
  end_date: string;
  is_ongoing?: boolean;
};

interface ChangeEndDateDialogProps {
  contract: EndDateContract | null;
  /** Shown in the description, e.g. the client's name. */
  personName?: string;
  onOpenChange: (open: boolean) => void;
  onChanged: () => void;
}

/**
 * Trainer extends, shortens or removes the end of an active contract. Takes
 * effect immediately: no request for the client to accept.
 */
export function ChangeEndDateDialog({
  contract,
  personName,
  onOpenChange,
  onChanged,
}: ChangeEndDateDialogProps) {
  const t = useTranslations('ContractEndDate');
  const tShared = useTranslations();
  const locale = useLocale();
  const [duration, setDuration] = useState<ContractDuration>('ongoing');
  const [customEndDate, setCustomEndDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const today = todayIso();
  const startIso = contract ? apiDateToInputDate(contract.start_date) : today;
  // A contract that starts later can't end before it starts.
  const minEnd = startIso > today ? startIso : today;
  const currentEnd =
    contract && !isOngoingContract(contract) ? apiDateToInputDate(contract.end_date) : '';

  useEffect(() => {
    if (!contract) return;
    if (isOngoingContract(contract)) {
      setDuration('ongoing');
      setCustomEndDate('');
    } else {
      setDuration('custom');
      setCustomEndDate(apiDateToInputDate(contract.end_date));
    }
  }, [contract]);

  const newEnd = durationEndIso(duration, minEnd, customEndDate);
  const unchanged = newEnd === currentEnd;
  const invalid = (duration === 'custom' && !customEndDate) || (newEnd !== '' && newEnd < minEnd);

  const handleSave = async () => {
    if (!contract || unchanged || invalid) return;
    setIsSubmitting(true);
    try {
      await changeContractEndDate(contract.id, newEnd ? inputDateToApiDate(newEnd) : '', locale);
      toast.success(newEnd ? t('saved_fixed') : t('saved_ongoing'));
      onOpenChange(false);
      onChanged();
    } catch (error) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={contract !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>
            {personName ? t('description_with_name', { name: personName }) : t('description')}
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          <ContractDurationPicker
            id="change-end-date"
            label={t('new_length')}
            value={duration}
            onChange={setDuration}
            customEndDate={customEndDate}
            onCustomEndDateChange={setCustomEndDate}
            startDate={minEnd}
            minEndDate={minEnd}
          />
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            {tShared('Cancel')}
          </Button>
          <Button
            className="rounded-full"
            onClick={handleSave}
            disabled={isSubmitting || unchanged || invalid}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t('save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
