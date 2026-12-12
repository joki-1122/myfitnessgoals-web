'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { deleteAccount } from '@/lib/services';
import { getToastErrorMessage } from '@/lib/errorHandler';
import { localePrefix } from '@/lib/locale-path';
import { AlertTriangle, Trash2, Loader2, Check } from 'lucide-react';

interface DeleteAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteAccountDialog({ open, onOpenChange }: DeleteAccountDialogProps) {
  const t = useTranslations('Settings');
  const locale = useLocale();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);

  const confirmWord = t('delete_confirm_word');
  const isConfirmValid = confirmText.toUpperCase() === confirmWord.toUpperCase();
  const canDelete = isConfirmValid && acknowledged;

  const handleClose = () => {
    setConfirmText('');
    setAcknowledged(false);
    onOpenChange(false);
  };

  async function handleDelete() {
    if (!canDelete) return;

    setIsLoading(true);
    try {
      await deleteAccount(locale);

      // Clear local storage and redirect to login
      localStorage.clear();
      toast.success(t('account_deleted_successfully'));
      router.push(`${localePrefix(locale)}/login`);
    } catch (error: unknown) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-error">
            <AlertTriangle className="w-5 h-5" />
            {t('delete_account_title')}
          </DialogTitle>
          <DialogDescription className="text-left">{t('delete_account_warning')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {/* Warning Box */}
          <div className="p-4 rounded-lg bg-error/10 border border-error/30">
            <p className="text-sm font-normal text-error mb-2">
              {t('delete_account_consequences_title')}
            </p>
            <ul className="text-sm text-error space-y-1 list-disc list-inside">
              <li>{t('delete_consequence_profile')}</li>
              <li>{t('delete_consequence_data')}</li>
              <li>{t('delete_consequence_messages')}</li>
              <li>{t('delete_consequence_subscription')}</li>
              <li>{t('delete_consequence_clients')}</li>
              <li>{t('delete_consequence_irreversible')}</li>
            </ul>
          </div>

          {/* Acknowledgment Checkbox */}
          <label className="flex items-start gap-3 cursor-pointer group">
            <div className="relative mt-0.5">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                disabled={isLoading}
                className="sr-only peer"
              />
              <div
                className={`
                                w-5 h-5 rounded border-2 flex items-center justify-center transition-all
                                ${
                                  acknowledged
                                    ? 'bg-error border-error'
                                    : 'border-muted-foreground/40 group-hover:border-muted-foreground/60'
                                }
                                ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
                            `}
              >
                {acknowledged && <Check className="w-3.5 h-3.5 text-primary-foreground" />}
              </div>
            </div>
            <span className="text-sm text-muted-foreground leading-relaxed">
              {t('delete_acknowledge_label')}
            </span>
          </label>

          {/* Confirmation Input */}
          <div className="space-y-2">
            <Label htmlFor="confirm-delete" className="text-sm">
              {t('delete_confirm_instruction', { word: confirmWord })}
            </Label>
            <Input
              id="confirm-delete"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={confirmWord}
              disabled={isLoading}
              className={`${
                confirmText && !isConfirmValid
                  ? 'border-error focus-visible:ring-error'
                  : confirmText && isConfirmValid
                    ? 'border-success focus-visible:ring-success'
                    : ''
              }`}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={handleClose}
              disabled={isLoading}
              className="flex-1 rounded-full"
            >
              {t('Cancel')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="default"
              onClick={handleDelete}
              disabled={!canDelete || isLoading}
              className="flex-1 rounded-full"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t('Deleting')}
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  {t('Delete Account')}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
