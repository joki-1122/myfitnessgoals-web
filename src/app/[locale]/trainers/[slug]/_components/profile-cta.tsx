'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ArrowRight, UserPlus } from 'lucide-react';
import { localePrefix } from '@/lib/locale-path';
import { StoreButtons } from './store-buttons';
import { useProfileViewer } from './use-profile-viewer';

export function ProfileCTA({
  trainerName,
  trainerId,
  slug,
  locale,
}: {
  trainerName: string;
  trainerId: string;
  slug: string;
  locale: string;
}) {
  const t = useTranslations('TrainerProfile');
  // Default anonymous desktop on SSR and first client render → no hydration flash.
  // Ad clicks (majority of traffic) see the correct CTA immediately.
  const { auth, isPhone } = useProfileViewer();

  const firstName = trainerName.split(' ')[0] ?? trainerName;
  const registerUrl = `${localePrefix(locale)}/register?redirect=${localePrefix(locale)}/trainers/${slug}`;
  const contractUrl = `/contract?trainer=${trainerId}`;

  // Trainers don't book other trainers; they only see the app buttons (#209)
  if (auth === 'trainer') {
    return (
      <div className="space-y-3 text-center">
        <p className="text-sm text-muted-foreground">{t('also_on_mobile')}</p>
        <StoreButtons slug={slug} source="profile_cta" />
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-gradient-to-br from-primary/5 via-primary/10 to-info/5 border border-primary/20 p-8 text-center space-y-4">
      <h3 className="text-[22px] font-light tracking-tight text-foreground font-[family-name:var(--font-display)]">
        {t('Start Training', { name: firstName })}
      </h3>

      {isPhone ? (
        // Phones can't use the web app: the app is the way to book (#209)
        <>
          <p className="text-muted-foreground max-w-md mx-auto">
            {t('app_cta_description', { name: trainerName })}
          </p>
          <StoreButtons slug={slug} source="profile_cta" />
        </>
      ) : (
        <>
          <p className="text-muted-foreground max-w-md mx-auto">
            {t('start_training_description')}
          </p>
          {auth === 'anonymous' ? (
            <Button asChild size="lg" className="rounded-full text-base px-8 gap-2">
              <a href={registerUrl}>
                <UserPlus className="h-5 w-5" />
                {t('Sign up to start')}
              </a>
            </Button>
          ) : (
            <Button asChild size="lg" className="rounded-full text-base px-8 gap-2">
              <a href={contractUrl}>
                <ArrowRight className="h-5 w-5" />
                {t('Request Session')}
              </a>
            </Button>
          )}
          <div className="space-y-2 pt-2">
            <p className="text-xs text-muted-foreground">{t('also_on_mobile')}</p>
            <StoreButtons slug={slug} source="profile_cta" />
          </div>
        </>
      )}
    </div>
  );
}
