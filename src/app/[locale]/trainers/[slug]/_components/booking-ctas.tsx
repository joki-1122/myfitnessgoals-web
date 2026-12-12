'use client';

import { useTranslations } from 'next-intl';
import { ArrowRight, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { localePrefix } from '@/lib/locale-path';
import { appLink, storeLink, trackStoreClick } from './store-buttons';
import { useProfileViewer, type ViewerAuth } from './use-profile-viewer';

function buildHref(auth: ViewerAuth, trainerId: string, slug: string, locale: string): string {
  if (auth === 'anonymous')
    return `${localePrefix(locale)}/register?redirect=${localePrefix(locale)}/trainers/${slug}`;
  return `/contract?trainer=${trainerId}`;
}

type BookingProps = {
  trainerId: string;
  slug: string;
  locale: string;
};

export function HeroBookButton(props: BookingProps) {
  const t = useTranslations('TrainerProfile');
  const { auth, isPhone, platform } = useProfileViewer();

  if (auth === 'trainer') return null;

  // Phones can't use the web app, so the booking button leads to the app (#209)
  if (isPhone) {
    // Same tab: a new one would be left blank once the app or store takes over
    const { store, href } = appLink(platform);
    return (
      <Button asChild size="lg" className="rounded-full gap-2 shadow-sm">
        <a href={href} onClick={() => trackStoreClick(store, 'hero', props.slug)}>
          <Smartphone className="h-4 w-4" />
          {t('continue_in_app')}
        </a>
      </Button>
    );
  }

  const href = buildHref(auth, props.trainerId, props.slug, props.locale);
  const label = auth === 'anonymous' ? t('Sign up to start') : t('Request Session');

  return (
    <Button asChild size="lg" className="rounded-full gap-2 shadow-sm">
      <a href={href}>
        {label}
        <ArrowRight className="h-4 w-4" />
      </a>
    </Button>
  );
}

type StickyBarProps = BookingProps & {
  trainerName: string;
  acceptingClients: boolean;
  priceDisplay: string | null;
};

export function StickyMobileBookBar({
  trainerId,
  slug,
  locale,
  trainerName,
  acceptingClients,
  priceDisplay,
}: StickyBarProps) {
  const t = useTranslations('TrainerProfile');
  const { auth, isPhone, platform } = useProfileViewer();

  // On phones this bar is the "Get the app" banner, for every visitor (#209).
  // Elsewhere it's the booking bar, only when the trainer takes clients.
  if (!isPhone && (auth === 'trainer' || !acceptingClients)) return null;

  const firstName = trainerName.split(' ')[0] ?? trainerName;
  const app = isPhone ? storeLink(platform) : null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/95 shadow-card backdrop-blur supports-[backdrop-filter]:bg-background/85 lg:hidden"
      role="region"
      aria-label={app ? t('get_app') : t('book_now')}
    >
      <div
        className="flex items-center gap-3 px-4 py-3"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        {app ? (
          <>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Smartphone className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-normal text-foreground">
                {t('app_banner_title', { name: firstName })}
              </p>
              <p className="truncate text-xs text-muted-foreground">{t('app_banner_subtitle')}</p>
            </div>
            <Button asChild size="default" className="shrink-0 rounded-full">
              <a href={app.href} onClick={() => trackStoreClick(app.store, 'app_banner', slug)}>
                {t('get_app')}
              </a>
            </Button>
          </>
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-normal text-foreground">{trainerName}</p>
              {priceDisplay && (
                <p className="text-xs text-muted-foreground">
                  {t('from_price', { price: priceDisplay })}
                </p>
              )}
            </div>
            <Button asChild size="default" className="shrink-0 gap-1.5 rounded-full">
              <a href={buildHref(auth, trainerId, slug, locale)}>
                {t('book')}
                <ArrowRight className="h-4 w-4" />
              </a>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
