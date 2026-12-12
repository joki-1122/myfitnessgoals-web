'use client';

import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useTheme } from 'next-themes';
import { ExerciseTemplate } from '@/models/exercise';
import { useTranslations } from 'next-intl';
import type { IMuscleStats } from 'react-body-highlighter';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, Dumbbell } from 'lucide-react';
import Image from 'next/image';
import { extractYouTubeId, getYouTubeEmbedUrl } from '@/lib/youtube';
import { buildHighlighterData } from '@/lib/muscle-mapping';

const Model = dynamic(() => import('react-body-highlighter'), { ssr: false });

interface ExerciseTemplateInfoModalProps {
  template: ExerciseTemplate;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Reverse map: react-body-highlighter muscle name → app MuscleGroup enum value
const HIGHLIGHTER_TO_APP: Record<string, string> = {
  abs: 'abdominals',
  'front-deltoids': 'shoulders',
  'back-deltoids': 'shoulders',
  biceps: 'biceps',
  triceps: 'triceps',
  forearm: 'forearms',
  quadriceps: 'quadriceps',
  hamstring: 'hamstrings',
  calves: 'calves',
  gluteal: 'glutes',
  abductors: 'abductors',
  adductor: 'adductors',
  'upper-back': 'upper_back',
  trapezius: 'traps',
  'lower-back': 'lower_back',
  chest: 'chest',
  neck: 'neck',
};

const THEME_COLORS = {
  light: {
    primary: '#0e5d8f',
    secondary: '#16b8b0',
    body: '#d4dfe8',
  },
  dark: {
    primary: '#67b8e8',
    secondary: '#62e3da',
    body: '#314351',
  },
} as const;

export function ExerciseTemplateInfoModal({
  template,
  open,
  onOpenChange,
}: ExerciseTemplateInfoModalProps) {
  const t = useTranslations('Exercise');
  const tShared = useTranslations();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const colors = isDark ? THEME_COLORS.dark : THEME_COLORS.light;

  const youtubeId = template.link ? extractYouTubeId(template.link) : null;
  const { anterior, posterior } = buildHighlighterData(
    template.primary_muscle_groups ?? [],
    template.secondary_muscle_groups ?? [],
  );
  const hasMuscles =
    (template.primary_muscle_groups?.length ?? 0) > 0 ||
    (template.secondary_muscle_groups?.length ?? 0) > 0;
  const hasVideo = !!youtubeId;
  const hasLink = !youtubeId && !!template.link;
  const [clickedMuscle, setClickedMuscle] = useState<string | null>(null);

  const handleMuscleClick = useCallback(
    (stats: IMuscleStats) => {
      const appMuscle = HIGHLIGHTER_TO_APP[stats.muscle];
      if (appMuscle) {
        setClickedMuscle(tShared(appMuscle));
        setTimeout(() => setClickedMuscle(null), 2000);
      }
    },
    [tShared],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto p-0 gap-0">
        {/* Header */}
        <DialogHeader className="px-6 pt-6 pb-4">
          <DialogDescription className="sr-only">{t('exercise_details')}</DialogDescription>
          <div className="flex items-center gap-4">
            {template.image_url ? (
              <Image
                src={template.image_url}
                alt={template.name}
                width={64}
                height={64}
                className="w-16 h-16 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center shrink-0">
                <Dumbbell className="h-7 w-7 text-muted-foreground" />
              </div>
            )}
            <div className="min-w-0 space-y-1.5">
              <DialogTitle className="text-xl font-light leading-tight">
                {template.name}
              </DialogTitle>
              <div className="flex flex-wrap items-center gap-1.5">
                {template.modality && (
                  <Badge variant="info" className="text-[10px] px-2 py-0.5">
                    {t(`modality_${template.modality}`)}
                  </Badge>
                )}
                {template.equipments?.map((eq) => (
                  <Badge key={eq} variant="outline" className="text-[10px] px-2 py-0.5">
                    <Dumbbell className="h-2.5 w-2.5 mr-0.5" />
                    {tShared(eq)}
                  </Badge>
                ))}
                {(template.created_by === null || template.created_by === undefined) && (
                  <Badge variant="secondary" className="text-[10px] px-2 py-0.5">
                    {t('system')}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="border-t" />

        {/* Body — responsive: stacked on mobile, side-by-side on sm+ */}
        <div className="px-6 py-4 space-y-4">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            {/* Left — description + muscles */}
            <div className="flex-1 min-w-0 space-y-4">
              {/* Description */}
              {template.description ? (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {template.description}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground/60 italic">{t('no_description')}</p>
              )}

              {/* External link */}
              {hasLink && (
                <a
                  href={template.link!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-normal text-primary hover:text-primary/80 transition-colors min-h-[44px]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {t('visit_link')}
                </a>
              )}

              {/* Muscle groups */}
              {hasMuscles && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-light text-foreground">{t('targeted_muscles')}</h3>

                  {/* Primary */}
                  {(template.primary_muscle_groups?.length ?? 0) > 0 && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full inline-block shrink-0"
                          style={{ backgroundColor: colors.primary }}
                        />
                        <span className="text-xs font-normal text-foreground">
                          {t('primary_muscles_label')}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1 pl-3.5">
                        {template.primary_muscle_groups?.map((m) => (
                          <span
                            key={m}
                            className="text-[11px] px-2 py-0.5 rounded-md bg-primary/10 text-primary font-medium"
                          >
                            {tShared(m)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Secondary */}
                  {(template.secondary_muscle_groups?.length ?? 0) > 0 && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full inline-block shrink-0"
                          style={{ backgroundColor: colors.secondary }}
                        />
                        <span className="text-xs font-normal text-foreground">
                          {t('secondary_muscles_label')}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1 pl-3.5">
                        {template.secondary_muscle_groups?.map((m) => (
                          <span
                            key={m}
                            className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-medium"
                          >
                            {tShared(m)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right — anatomy models in subtle container */}
            {hasMuscles && (
              <div className="shrink-0 rounded-lg bg-muted/40 p-3 self-center sm:self-start">
                <div className="flex gap-1">
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] text-muted-foreground/70 mb-0.5">
                      {t('front_view')}
                    </span>
                    <Model
                      type="anterior"
                      data={anterior}
                      highlightedColors={[colors.secondary, colors.primary]}
                      bodyColor={colors.body}
                      style={{ width: '90px', cursor: 'pointer' }}
                      onClick={handleMuscleClick}
                    />
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] text-muted-foreground/70 mb-0.5">
                      {t('back_view')}
                    </span>
                    <Model
                      type="posterior"
                      data={posterior}
                      highlightedColors={[colors.secondary, colors.primary]}
                      bodyColor={colors.body}
                      style={{ width: '90px', cursor: 'pointer' }}
                      onClick={handleMuscleClick}
                    />
                  </div>
                </div>
                {/* Legend */}
                <div className="flex items-center justify-center gap-3 mt-2">
                  <div className="flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-full inline-block"
                      style={{ backgroundColor: colors.primary }}
                    />
                    <span className="text-[10px] text-muted-foreground">
                      {t('primary_muscles_label')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-full inline-block"
                      style={{ backgroundColor: colors.secondary }}
                    />
                    <span className="text-[10px] text-muted-foreground">
                      {t('secondary_muscles_label')}
                    </span>
                  </div>
                </div>
                {/* Clicked muscle name */}
                <div className="h-4 flex items-center justify-center mt-1">
                  {clickedMuscle && (
                    <span className="text-[10px] font-normal text-foreground animate-in fade-in duration-150">
                      {clickedMuscle}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Video — full width below */}
          {hasVideo && (
            <div className="rounded-lg overflow-hidden border bg-black">
              <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
                <iframe
                  className="absolute inset-0 w-full h-full"
                  src={getYouTubeEmbedUrl(youtubeId!)}
                  title={template.name}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
