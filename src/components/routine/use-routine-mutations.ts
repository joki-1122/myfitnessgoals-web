'use client';

import { useCallback, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { CreateRoutine, Routine, UpdateRoutine } from '@/models/routine';
import { createRoutine, updateRoutine } from '@/lib/services';

// Shared by every create-routine surface (full page, program-builder modal)
// so the save/error-handling behavior only needs to change in one place.
export function useCreateRoutineMutation(locale: string, onSuccess: (routine: Routine) => void) {
  const t = useTranslations('routines');
  const [isSaving, setIsSaving] = useState(false);

  const save = useCallback(
    async (routine: CreateRoutine) => {
      setIsSaving(true);
      try {
        const res = await createRoutine(routine, locale);
        toast.success(t('routine_created_successfully'));
        onSuccess(res.data as Routine);
      } catch (error) {
        console.error('Failed to create routine:', error);
        const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
        toast.error(detail || t('failed_to_create_routine'));
      } finally {
        setIsSaving(false);
      }
    },
    [locale, t, onSuccess],
  );

  return { isSaving, save };
}

// Shared by every edit-routine surface (full page, program-builder modal).
export function useUpdateRoutineMutation(
  routineId: string,
  locale: string,
  onSuccess: (updated: UpdateRoutine) => void,
) {
  const t = useTranslations('routines');
  const [isSaving, setIsSaving] = useState(false);

  const save = useCallback(
    async (updatedRoutine: UpdateRoutine) => {
      setIsSaving(true);
      try {
        await updateRoutine(routineId, updatedRoutine, locale);
        toast.success(t('routine_updated_successfully'));
        onSuccess(updatedRoutine);
      } catch (error) {
        // A 400 is an expected validation rejection (localized `detail`), not a
        // system fault — warn instead of error so it doesn't read as a crash.
        if (axios.isAxiosError(error) && error.response?.status === 400) {
          const detail = error.response?.data?.detail;
          console.warn('Routine update rejected:', detail ?? error.message);
          toast.error(detail || t('failed_to_update_routine'));
        } else {
          console.error('Failed to update routine:', error);
          toast.error(t('failed_to_update_routine'));
        }
      } finally {
        setIsSaving(false);
      }
    },
    [routineId, locale, t, onSuccess],
  );

  return { isSaving, save };
}
