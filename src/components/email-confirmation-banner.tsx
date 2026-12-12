'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Loader2, MailWarning } from 'lucide-react';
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
import { getToastErrorMessage } from '@/lib/errorHandler';
import {
  changeUnconfirmedEmail,
  getEmailStatus,
  resendEmailConfirmation,
  type EmailStatus,
} from '@/lib/services';

/**
 * Shown at the top of the app while the user's email is unconfirmed (#355).
 * Users can use the app right away; confirming is only needed for a few
 * actions (payments, a public portfolio, new chats with strangers).
 */
export function EmailConfirmationBanner() {
  const t = useTranslations('EmailConfirmation');
  const locale = useLocale();
  const [status, setStatus] = useState<EmailStatus | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [changeOpen, setChangeOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [isChanging, setIsChanging] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getEmailStatus(locale)
      .then((res) => {
        if (!cancelled) setStatus(res.data);
      })
      .catch(() => {
        // Not critical: without the status we simply don't show the banner.
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  if (!status || status.email_confirmed) return null;

  const handleResend = async () => {
    setIsResending(true);
    try {
      await resendEmailConfirmation(locale);
      toast.success(t('resent', { email: status.email }));
    } catch (error) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setIsResending(false);
    }
  };

  const handleChange = async () => {
    const email = newEmail.trim();
    if (!email) return;
    setIsChanging(true);
    try {
      await changeUnconfirmedEmail(email, locale);
      setStatus({ email, email_confirmed: false });
      setChangeOpen(false);
      setNewEmail('');
      toast.success(t('changed', { email }));
    } catch (error) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setIsChanging(false);
    }
  };

  return (
    <>
      <div
        role="status"
        className="mx-4 lg:mx-6 mt-3 flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3"
      >
        <MailWarning className="h-5 w-5 shrink-0 text-warning" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground">{t('title')}</p>
          <p className="text-sm text-muted-foreground break-words">
            {t('description', { email: status.email })}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            className="rounded-full"
            onClick={() => setChangeOpen(true)}
          >
            {t('change_email')}
          </Button>
          <Button size="sm" className="rounded-full" onClick={handleResend} disabled={isResending}>
            {isResending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {t('resend')}
          </Button>
        </div>
      </div>

      <Dialog open={changeOpen} onOpenChange={setChangeOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('change_title')}</DialogTitle>
            <DialogDescription>
              {t('change_description', { email: status.email })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="new-email">{t('new_email')}</Label>
            <Input
              id="new-email"
              type="email"
              autoComplete="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleChange();
              }}
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setChangeOpen(false)} disabled={isChanging}>
              {t('cancel')}
            </Button>
            <Button
              className="rounded-full"
              onClick={handleChange}
              disabled={isChanging || !newEmail.trim()}
            >
              {isChanging && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {t('change_submit')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
