'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { RoutineBuilder } from '@/components/routine/RoutineBuilder';
import { useUpdateRoutineMutation } from '@/components/routine/use-routine-mutations';
import { Routine, Workout } from '@/models/routine';
import { getRoutine, getLastClientWorkoutForRoutine, getContractsPaginated } from '@/lib/services';
import { toast } from 'sonner';
import { Loader2, ChevronLeft } from 'lucide-react';
import Link from 'next/link';

type AssignedClient = {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  assets?: { url?: string }[];
};

export default function EditRoutinePage() {
  const t = useTranslations('routines');
  const locale = useLocale();
  const router = useRouter();
  const params = useParams();
  const routineId = params.id as string;

  const [routine, setRoutine] = useState<Routine | null>(null);
  const [lastWorkout, setLastWorkout] = useState<Workout | null>(null);
  const [assignedClient, setAssignedClient] = useState<AssignedClient | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { isSaving, save } = useUpdateRoutineMutation(routineId, locale, () => {});

  const loadData = useCallback(async () => {
    try {
      const routineResponse = await getRoutine(routineId, locale);
      const loadedRoutine: Routine = routineResponse.data;
      setRoutine(loadedRoutine);

      if (loadedRoutine.user_id) {
        const clientId = loadedRoutine.user_id;
        await Promise.allSettled([
          getLastClientWorkoutForRoutine(clientId, routineId, locale).then((res) => {
            if (res.data) setLastWorkout(res.data);
          }),
          // Backend doesn't reliably filter by client_id, so request a page and find the match.
          getContractsPaginated(locale, 1, 50, undefined, undefined, clientId).then((res) => {
            const items: { client_id?: string; client?: AssignedClient }[] = res.data?.items ?? [];
            const contract = items.find((c) => c.client_id === clientId);
            if (contract?.client) setAssignedClient(contract.client);
          }),
        ]);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      toast.error(t('failed_to_load_routine'));
      router.push('/routines');
    } finally {
      setIsLoading(false);
    }
  }, [routineId, locale, t, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2 border-b bg-muted/30 shrink-0">
        <Link
          href={routine.user_id ? `/trainer/${routine.user_id}` : '/routines'}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          {assignedClient
            ? `${assignedClient.first_name} ${assignedClient.last_name}`
            : t('routines')}
        </Link>
      </div>
      <RoutineBuilder
        initialRoutine={routine}
        onSave={save}
        isSaving={isSaving}
        lastWorkout={lastWorkout}
      />
    </div>
  );
}
