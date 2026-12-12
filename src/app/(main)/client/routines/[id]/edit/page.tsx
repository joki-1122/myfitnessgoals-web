'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { RoutineBuilder } from '@/components/routine/RoutineBuilder';
import { Routine, UpdateRoutine } from '@/models/routine';
import { getRoutine, updateRoutine } from '@/lib/services';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

export default function ClientEditRoutinePage() {
  const t = useTranslations('routines');
  const locale = useLocale();
  const router = useRouter();
  const params = useParams();
  const routineId = params.id as string;

  const [routine, setRoutine] = useState<Routine | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const routineResponse = await getRoutine(routineId, locale);
      const loadedRoutine: Routine = routineResponse.data;
      const currentUserId = typeof window !== 'undefined' ? localStorage.getItem('user_id') : null;
      if (loadedRoutine.created_by && currentUserId && loadedRoutine.created_by !== currentUserId) {
        toast.error(t('routine_assigned_read_only'));
        router.push('/client/routines');
        return;
      }
      setRoutine(loadedRoutine);
    } catch (error) {
      console.error('Failed to load data:', error);
      toast.error(t('failed_to_load_routine'));
      router.push('/client/routines');
    } finally {
      setIsLoading(false);
    }
  }, [routineId, locale, t, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (updatedRoutine: UpdateRoutine) => {
    setIsSaving(true);
    try {
      await updateRoutine(routineId, updatedRoutine, locale);
      toast.success(t('routine_updated_successfully'));
    } catch (error) {
      console.error('Failed to update routine:', error);
      toast.error(t('failed_to_update_routine'));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!routine) {
    return null;
  }

  return (
    <div className="h-full flex flex-col">
      <RoutineBuilder initialRoutine={routine} onSave={handleSave} isSaving={isSaving} />
    </div>
  );
}
