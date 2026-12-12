'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { RoutineBuilder } from '@/components/routine/RoutineBuilder';
import { CreateRoutine } from '@/models/routine';
import { createRoutine } from '@/lib/services';
import { toast } from 'sonner';

export default function ClientCreateRoutinePage() {
  const t = useTranslations('routines');
  const locale = useLocale();
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (routine: CreateRoutine) => {
    setIsSaving(true);
    try {
      await createRoutine(routine, locale);
      toast.success(t('routine_created_successfully'));
      router.push('/client/routines');
    } catch (error) {
      console.error('Failed to create routine:', error);
      toast.error(t('failed_to_create_routine'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <RoutineBuilder onSave={handleSave} isSaving={isSaving} />
    </div>
  );
}
