'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { AlertCircle, Loader2 } from 'lucide-react';
import { getProgram } from '@/lib/services';
import type { Program } from '@/models/program';
import { Button } from '@/components/ui/button';
import { ProgramForm } from '../../_components/program-form';

export default function EditProgramPage() {
  const { id } = useParams<{ id: string }>();
  const locale = useLocale();
  const t = useTranslations('Programs');
  const [program, setProgram] = useState<Program | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadProgram = useCallback(() => {
    setLoading(true);
    setLoadError(false);
    getProgram(id, locale)
      .then(setProgram)
      .catch((error) => {
        console.error('Failed to load program:', error);
        setLoadError(true);
      })
      .finally(() => setLoading(false));
  }, [id, locale]);

  useEffect(() => {
    loadProgram();
  }, [loadProgram]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[60vh]">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (loadError || !program) {
    return (
      <div className="flex items-center justify-center h-full min-h-[60vh]">
        <div className="flex flex-col items-center gap-4 text-center">
          <AlertCircle className="h-12 w-12 text-destructive/60" />
          <p className="text-sm font-medium">{t('failed_to_load_program')}</p>
          <Button variant="outline" onClick={loadProgram}>
            {t('retry')}
          </Button>
        </div>
      </div>
    );
  }

  return <ProgramForm program={program} />;
}
