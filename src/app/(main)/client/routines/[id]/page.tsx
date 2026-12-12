'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { RoutineBuilder } from '@/components/routine/RoutineBuilder';
import { Routine } from '@/models/routine';
import { getRoutine } from '@/lib/services';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

export default function ClientViewRoutinePage() {
  const t = useTranslations('routines');
  const locale = useLocale();
  const router = useRouter();
  const params = useParams();
  const routineId = params.id as string;

  const [routine, setRoutine] = useState<Routine | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const routineResponse = await getRoutine(routineId, locale);
      setRoutine(routineResponse.data);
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
      <RoutineBuilder initialRoutine={routine} readOnly />
    </div>
  );
}
