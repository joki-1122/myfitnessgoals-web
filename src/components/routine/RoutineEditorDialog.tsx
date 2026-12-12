'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RoutineBuilder } from './RoutineBuilder';
import { useCreateRoutineMutation, useUpdateRoutineMutation } from './use-routine-mutations';
import { getRoutine } from '@/lib/services';
import { Routine } from '@/models/routine';

interface RoutineEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Set to edit an existing routine; leave undefined/null to create a new one.
  routineId?: string | null;
  onSaved: (routine: Pick<Routine, 'id' | 'title'>) => void;
}

export function RoutineEditorDialog({
  open,
  onOpenChange,
  routineId,
  onSaved,
}: RoutineEditorDialogProps) {
  const t = useTranslations('routines');
  const locale = useLocale();
  const isEdit = !!routineId;

  const [routine, setRoutine] = useState<Routine | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!open || !routineId) {
      setRoutine(null);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    getRoutine(routineId, locale)
      .then((res) => {
        if (!cancelled) setRoutine(res.data);
      })
      .catch(() => {
        if (!cancelled) {
          toast.error(t('failed_to_load_routine'));
          onOpenChange(false);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, routineId, locale]);

  const { isSaving: isCreating, save: createSave } = useCreateRoutineMutation(locale, (created) => {
    onSaved({ id: created.id, title: created.title });
    onOpenChange(false);
  });

  const { isSaving: isUpdating, save: updateSave } = useUpdateRoutineMutation(
    routineId ?? '',
    locale,
    (updated) => {
      onSaved({ id: routineId as string, title: updated.title ?? routine?.title ?? '' });
      onOpenChange(false);
    },
  );

  const handleSave = isEdit ? updateSave : createSave;
  const isSaving = isEdit ? isUpdating : isCreating;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-6xl w-[95vw] h-[85vh] max-h-[85vh] flex flex-col overflow-hidden p-0 gap-0">
        <DialogHeader className="px-4 py-3 border-b border-border shrink-0">
          <DialogTitle className="text-base font-medium">
            {isEdit ? t('edit_routine') : t('create_routine')}
          </DialogTitle>
        </DialogHeader>
        <div className="flex-1 min-h-0 overflow-hidden">
          {isLoading ? (
            <div className="h-full flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <RoutineBuilder
              key={routineId ?? 'new'}
              initialRoutine={routine ?? undefined}
              onSave={handleSave}
              isSaving={isSaving}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
