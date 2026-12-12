'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/components/analytics/GoogleAnalytics';
import { siteDetails } from '@/data/landing/siteDetails';
import { cn } from '@/lib/utils';
import type { StorePlatform } from './use-profile-viewer';

export type StoreSource = 'hero' | 'profile_cta' | 'app_banner';
type Store = 'app_store' | 'google_play';

const STORE_URL: Record<Store, string> = {
  app_store: siteDetails.appStoreUrl,
  google_play: siteDetails.playStoreUrl,
};

/** The store for this phone, or the App Store when it can't be told. */
export function storeFor(platform: StorePlatform): Store {
  return platform === 'android' ? 'google_play' : 'app_store';
}

export function trackStoreClick(store: Store, source: StoreSource, slug: string) {
  trackEvent('app_store_click', { store, source, trainer_slug: slug });
}

export function storeLink(platform: StorePlatform) {
  const store = storeFor(platform);
  return { store, href: STORE_URL[store] };
}

/**
 * "Continue in the app" (#209). Android gets an intent link: Chrome opens the app when
 * it's installed (any build that handles our scheme, debug included) and falls back
 * to Google Play. iOS can't try a custom scheme without an error alert when the app
 * is missing, so it goes to the App Store, whose page shows "Open" if it's installed.
 */
export function appLink(platform: StorePlatform) {
  const { store, href } = storeLink(platform);
  if (store !== 'google_play') return { store, href };
  const scheme = (siteDetails.deepLinkScheme ?? 'myfitnessgoals://').replace('://', '');
  return {
    store,
    href: `intent://open#Intent;scheme=${scheme};S.browser_fallback_url=${encodeURIComponent(href)};end`,
  };
}

const AppleIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
  </svg>
);

const PlayIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M3,20.5V3.5C3,2.91 3.34,2.39 3.84,2.15L13.69,12L3.84,21.85C3.34,21.6 3,21.09 3,20.5M16.81,15.12L6.05,21.34L14.54,12.85L16.81,15.12M20.16,10.81C20.5,11.08 20.75,11.5 20.75,12C20.75,12.5 20.53,12.9 20.18,13.18L17.89,14.5L15.39,12L17.89,9.5L20.16,10.81M6.05,2.66L16.81,8.88L14.54,11.15L6.05,2.66Z" />
  </svg>
);

/** App Store and Google Play buttons; every click is tracked (#209). */
export function StoreButtons({
  slug,
  source,
  className,
}: {
  slug: string;
  source: StoreSource;
  className?: string;
}) {
  const t = useTranslations('TrainerProfile');
  const stores: { store: Store; label: string; Icon: () => React.JSX.Element }[] = [
    { store: 'app_store', label: t('download_app_store'), Icon: AppleIcon },
    { store: 'google_play', label: t('download_play_store'), Icon: PlayIcon },
  ];

  return (
    <div className={cn('flex flex-wrap justify-center gap-2', className)}>
      {stores.map(({ store, label, Icon }) => (
        <Button key={store} asChild variant="outline" className="rounded-full gap-2">
          <a
            href={STORE_URL[store]}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackStoreClick(store, source, slug)}
          >
            <Icon />
            {label}
          </a>
        </Button>
      ))}
    </div>
  );
}
