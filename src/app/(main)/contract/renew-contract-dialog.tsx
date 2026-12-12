'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { renewContract } from '@/lib/services';
import { getToastErrorMessage } from '@/lib/errorHandler';
import { apiDateToInputDate, formatDate, inputDateToApiDate } from '@/lib/date-utils';
import type { Contract } from './contract-columns';

const DATE_FMT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };

function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().split('T')[0];
}

/** Suggest a renewal as long as the current contract (at least 30 days). */
function suggestedEndDate(startIso: string, endIso: string): string {
  const length = Math.round((Date.parse(endIso) - Date.parse(startIso)) / 86_400_000);
  return addDays(endIso, Math.max(30, Number.isFinite(length) ? length : 30));
}

interface RenewContractDialogProps {
  contract: Contract | null;
  onOpenChange: (open: boolean) => void;
  onRenewed: () => void;
}

export function RenewContractDialog({
  contract,
  onOpenChange,
  onRenewed,
}: RenewContractDialogProps) {
  const t = useTranslations('Contract');
  const tShared = useTranslations();
  const locale = useLocale();
  const [endDate, setEndDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentEndIso = contract ? apiDateToInputDate(contract.end_date) : '';
  const minEndIso = currentEndIso ? addDays(currentEndIso, 1) : '';

  useEffect(() => {
    if (contract) {
      setEndDate(suggestedEndDate(apiDateToInputDate(contract.start_date), currentEndIso));
    }
  }, [contract, currentEndIso]);

  const person = contract?.client ?? contract?.trainer;
  const personName = person ? `${person.first_name} ${person.last_name}` : '';

  const handleSubmit = async () => {
    if (!contract || !endDate || endDate < minEndIso) return;
    setIsSubmitting(true);
    try {
      await renewContract(contract.id, inputDateToApiDate(endDate), locale);
      toast.success(t('renewal_requested_successfully'));
      onRenewed();
      onOpenChange(false);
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
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-primary" />
            {t('renew_title')}
          </DialogTitle>
          <DialogDescription>
            {t('renew_description', {
              name: personName,
              date: contract ? formatDate(contract.end_date, locale, DATE_FMT) : '',
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="renew-end-date">{t('renew_new_end_date')}</Label>
          <Input
            id="renew-end-date"
            type="date"
            value={endDate}
            min={minEndIso}
            onChange={(e) => setEndDate(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">{t('renew_hint')}</p>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            {tShared('Cancel')}
          </Button>
          <Button
            className="rounded-full"
            onClick={handleSubmit}
            disabled={isSubmitting || !endDate || endDate < minEndIso}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {t('renew_send')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
