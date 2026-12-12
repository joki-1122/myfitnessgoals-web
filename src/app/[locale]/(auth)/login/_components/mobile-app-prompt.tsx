'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { siteDetails } from '@/data/landing/siteDetails';

const PlayIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
    <path d="M3,20.5V3.5C3,2.91 3.34,2.39 3.84,2.15L13.69,12L3.84,21.85C3.34,21.6 3,21.09 3,20.5M16.81,15.12L6.05,21.34L14.54,12.85L16.81,15.12M20.16,10.81C20.5,11.08 20.75,11.5 20.75,12C20.75,12.5 20.53,12.9 20.18,13.18L17.89,14.5L15.39,12L17.89,9.5L20.16,10.81M6.05,2.66L16.81,8.88L14.54,11.15L6.05,2.66Z" />
  </svg>
);

const AppleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
  </svg>
);

export function MobileAppPrompt() {
  const t = useTranslations('Login');

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-3xl font-light tracking-tight text-foreground">{t('Get the App')}</h2>
        <p className="text-muted-foreground">{t('app_download_description')}</p>
      </div>

      {/* App mockup */}
      <div className="flex justify-center">
        <div className="relative w-40">
          <Image
            src="/images/mobile-app-dashboard.png"
            alt="MyFitnessGoals App"
            width={320}
            height={640}
            className="w-full h-auto drop-shadow-sm rounded-xl"
            priority
          />
        </div>
      </div>

      {/* Download buttons */}
      <div className="space-y-3">
        <Button
          variant="outline"
          className="w-full h-12 rounded-full border-border bg-muted hover:bg-muted/80 justify-start gap-3 px-4"
          onClick={() => window.open(siteDetails.appStoreUrl, '_blank', 'noopener,noreferrer')}
        >
          <AppleIcon />
          <span className="text-foreground font-normal">{t('download_app_store')}</span>
        </Button>
        <Button
          variant="outline"
          className="w-full h-12 rounded-full border-border bg-muted hover:bg-muted/80 justify-start gap-3 px-4"
          onClick={() => window.open(siteDetails.playStoreUrl, '_blank', 'noopener,noreferrer')}
        >
          <PlayIcon />
          <span className="text-foreground font-normal">{t('download_play_store')}</span>
        </Button>
      </div>
    </div>
  );
}
