'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cancelProgramAssignment } from '@/lib/services';
import { getToastErrorMessage } from '@/lib/errorHandler';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

interface CancelProgramDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignmentId: string;
  programTitle: string;
  counts: { planned: number; missed: number; done: number };
  locale: string;
  /** Offered as the lighter alternative; hidden when not given (e.g. before the program starts). */
  onMoveDayInstead?: () => void;
  onCancelled: () => void;
}

/** The client cancels their own program: planned sessions go, done history stays. */
export function CancelProgramDialog({
  open,
  onOpenChange,
  assignmentId,
  programTitle,
  counts,
  locale,
  onMoveDayInstead,
  onCancelled,
}: CancelProgramDialogProps) {
  const t = useTranslations('Calendar');
  const [cancelling, setCancelling] = useState(false);

  const confirm = async () => {
    setCancelling(true);
    try {
      await cancelProgramAssignment(assignmentId, locale);
      toast.success(t('cancelSuccess'));
      onOpenChange(false);
      onCancelled();
    } catch (error) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={(o) => !cancelling && onOpenChange(o)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('cancelTitle', { program: programTitle })}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3 text-sm text-muted-foreground">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  {counts.missed > 0
                    ? t('cancelRemoved', { planned: counts.planned, missed: counts.missed })
                    : t('cancelRemovedUpcoming', { count: counts.planned })}
                </li>
                {counts.done > 0 && <li>{t('cancelKept', { count: counts.done })}</li>}
                <li>{t('cancelCoachSees')}</li>
              </ul>
              {onMoveDayInstead && (
                <p className="text-[13px]">
                  {t('cancelMoveHint')}{' '}
                  <button
                    type="button"
                    className="text-primary underline-offset-4 hover:underline"
                    onClick={() => {
                      onOpenChange(false);
                      onMoveDayInstead();
                    }}
                  >
                    {t('moveDay')}
                  </button>
                </p>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full" disabled={cancelling}>
            {t('cancelKeep')}
          </AlertDialogCancel>
          {/* A plain button, not AlertDialogAction, so the dialog stays open while the request runs. */}
          <Button
            variant="destructive"
            className="rounded-full"
            onClick={confirm}
            disabled={cancelling}
          >
            {cancelling && <Loader2 className="size-4 animate-spin" />}
            {t('cancelConfirm')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
