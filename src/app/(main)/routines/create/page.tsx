'use client';

import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { RoutineBuilder } from '@/components/routine/RoutineBuilder';
import { useCreateRoutineMutation } from '@/components/routine/use-routine-mutations';

export default function CreateRoutinePage() {
  const locale = useLocale();
  const router = useRouter();
  const { isSaving, save } = useCreateRoutineMutation(locale, () => router.push('/routines'));

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <RoutineBuilder onSave={save} isSaving={isSaving} />
    </div>
  );
}
