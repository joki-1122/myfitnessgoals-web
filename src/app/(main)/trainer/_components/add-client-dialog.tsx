'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { FileText, Search, CheckCircle2, UserX, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { lookupClientByEmail, createContractByTrainer } from '@/lib/services';
import { ContractDurationPicker } from '@/components/contract-duration-picker';
import { type ContractDuration, durationEndIso, todayIso } from '@/lib/contract-duration';
import { inputDateToApiDate } from '@/lib/date-utils';

type FoundClient = { id: string; first_name: string; last_name: string };

interface AddClientDialogProps {
  onSuccess?: () => void;
}

export function AddClientDialog({ onSuccess }: AddClientDialogProps) {
  const locale = useLocale();
  const t = useTranslations('Trainer');
  const tShared = useTranslations();

  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [isLooking, setIsLooking] = useState(false);
  const [lookupDone, setLookupDone] = useState(false);
  const [foundClient, setFoundClient] = useState<FoundClient | null>(null);
  const [duration, setDuration] = useState<ContractDuration>('ongoing');
  const [customEndDate, setCustomEndDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const reset = () => {
    setEmail('');
    setIsLooking(false);
    setLookupDone(false);
    setFoundClient(null);
    setDuration('ongoing');
    setCustomEndDate('');
    setIsSubmitting(false);
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) reset();
  };

  const handleLookup = async () => {
    if (!email.trim()) return;
    setIsLooking(true);
    setLookupDone(false);
    setFoundClient(null);
    try {
      const res = await lookupClientByEmail(email.trim(), locale);
      setFoundClient(res.data);
    } catch {
      setFoundClient(null);
    } finally {
      setIsLooking(false);
      setLookupDone(true);
    }
  };

  const today = todayIso();
  const endDate = durationEndIso(duration, today, customEndDate);
  const missingCustomEnd = duration === 'custom' && !customEndDate;

  const handleSubmit = async () => {
    if (!foundClient) return;
    if (missingCustomEnd) {
      toast.error(t('end_date_required'));
      return;
    }
    if (endDate && endDate < today) {
      toast.error(t('end_date_after_start'));
      return;
    }
    setIsSubmitting(true);
    try {
      // The contract starts today; no end date makes it ongoing.
      await createContractByTrainer(
        endDate
          ? { client_id: foundClient.id, end_date: inputDateToApiDate(endDate) }
          : { client_id: foundClient.id },
        locale,
      );
      toast.success(t('add_client_success'));
      handleOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { code?: string; detail?: string } } })?.response
        ?.data;
      if (data?.code === 'BIZ_CONTRACT_ALREADY_EXISTS') {
        toast.error(t('contract_already_exists'));
      } else {
        toast.error(data?.detail ?? tShared('Error'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" className="rounded-full">
          <FileText className="h-4 w-4 mr-2" />
          {t('add_client')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('add_client_title')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Email lookup */}
          <div className="space-y-2">
            <Label htmlFor="client-email">{t('client_email_label')}</Label>
            <div className="flex gap-2">
              <Input
                id="client-email"
                type="email"
                placeholder={t('client_email_placeholder')}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (lookupDone) {
                    setLookupDone(false);
                    setFoundClient(null);
                  }
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleLookup()}
                disabled={isLooking}
              />
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={handleLookup}
                disabled={!email.trim() || isLooking}
              >
                {isLooking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Lookup result */}
          {lookupDone &&
            (foundClient ? (
              <div className="rounded-lg border border-success/30 bg-success/10 px-4 py-3 flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                <div>
                  <p className="text-sm font-normal text-success-foreground">
                    {foundClient.first_name} {foundClient.last_name}
                  </p>
                  <p className="text-xs text-success">{t('client_found')}</p>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-muted bg-muted/40 px-4 py-3 flex items-center gap-3">
                <UserX className="h-5 w-5 text-muted-foreground shrink-0" />
                <p className="text-sm text-muted-foreground">{t('client_not_found')}</p>
              </div>
            ))}

          {/* Contract length — only shown once client is found */}
          {foundClient && (
            <div className="space-y-4 pt-1">
              <ContractDurationPicker
                id="add-client-duration"
                value={duration}
                onChange={setDuration}
                customEndDate={customEndDate}
                onCustomEndDateChange={setCustomEndDate}
                startDate={today}
              />
              <Button
                className="w-full rounded-full"
                onClick={handleSubmit}
                disabled={isSubmitting || missingCustomEnd}
              >
                {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {t('send_request')}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
