import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { heroDetails } from '@/data/landing/hero';
import { siteDetails } from '@/data/landing/siteDetails';
import { Container } from './Container';

interface HeroProps {
  locale: string;
}

export async function Hero({ locale }: HeroProps) {
  const t = await getTranslations({ locale, namespace: 'Landing.hero' });
  const siteName = siteDetails.siteName;

  return (
    <section
      className="relative isolate overflow-hidden bg-background pt-24 pb-12 md:pt-32 md:pb-20"
      aria-labelledby="hero-heading"
    >
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--background)_0%,var(--card)_58%,var(--background)_100%)]"
        aria-hidden="true"
      />
      <div className="absolute inset-x-0 top-16 -z-10 h-px bg-border/80" aria-hidden="true" />

      <Container className="relative">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-12 xl:gap-16">
          <article className="relative z-10 mx-auto w-full max-w-sm text-center sm:max-w-2xl lg:mx-0 lg:max-w-none lg:text-left">
            <div
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-normal text-primary dark:bg-primary/20 sm:px-4 sm:py-2 sm:text-sm"
              role="status"
              aria-label={t('badge_aria', { siteName })}
            >
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
              </span>
              {t('badge')}
            </div>

            <h1
              id="hero-heading"
              className="mx-auto mb-5 max-w-sm text-balance font-display text-4xl leading-[1.05] text-foreground sm:max-w-xl sm:text-5xl md:text-[3.25rem] lg:mx-0 lg:max-w-none lg:text-6xl"
            >
              <span className="block">{t('heading_line1')}</span>
              {t('heading_line2') ? (
                <span className="block text-primary">{t('heading_line2')}</span>
              ) : null}
              {t('heading_line3') ? <span className="block">{t('heading_line3')}</span> : null}
            </h1>

            <p className="mx-auto mb-6 w-full max-w-xs text-base font-light leading-7 text-muted-foreground sm:max-w-xl md:text-lg lg:mx-0">
              {t('subheading')}
            </p>

            <nav
              className="mx-auto flex w-full max-w-xs flex-col gap-2.5 sm:max-w-xl sm:flex-row sm:flex-wrap sm:justify-center sm:gap-3 lg:mx-0 lg:justify-start"
              aria-label={t('actions_aria')}
            >
              <a
                href={siteDetails.appStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-normal text-primary-foreground shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-card focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 sm:min-h-12 sm:w-auto sm:py-3 sm:text-base"
                aria-label={t('app_store_cta_aria', { siteName })}
                title={t('app_store_cta_title', { siteName })}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
                </svg>
                {t('cta_app_store')}
              </a>
              <a
                href={siteDetails.playStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-primary/40 bg-card px-5 py-2.5 text-sm font-normal text-primary shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-primary hover:bg-primary/5 hover:shadow-card focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 sm:min-h-12 sm:w-auto sm:py-3 sm:text-base"
                aria-label={t('play_store_cta_aria', { siteName })}
                title={t('play_store_cta_title', { siteName })}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M3,20.5V3.5C3,2.91 3.34,2.39 3.84,2.15L13.69,12L3.84,21.85C3.34,21.6 3,21.09 3,20.5M16.81,15.12L6.05,21.34L14.54,12.85L16.81,15.12M20.16,10.81C20.5,11.08 20.75,11.5 20.75,12C20.75,12.5 20.53,12.9 20.18,13.18L17.89,14.5L15.39,12L17.89,9.5L20.16,10.81M6.05,2.66L16.81,8.88L14.54,11.15L6.05,2.66Z" />
                </svg>
                {t('cta_play_store')}
              </a>
              <a
                href="#contact"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm font-normal text-foreground shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-muted hover:shadow-card focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 sm:min-h-12 sm:w-auto sm:py-3 sm:text-base"
                aria-label={t('secondary_cta_aria', { siteName })}
                title={t('secondary_cta_title', { siteName })}
              >
                {t('cta_secondary')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </nav>
          </article>

          <figure className="relative z-0 mx-auto flex w-full max-w-[280px] justify-center sm:max-w-[340px] lg:max-w-none lg:justify-end">
            <div className="relative w-full sm:w-[320px] lg:w-[340px]">
              <Image
                src={heroDetails.centerImageSrc}
                alt={t('image_alt', { siteName })}
                width={640}
                height={1280}
                className="h-auto w-full"
                priority
                sizes="(max-width: 640px) 280px, (max-width: 1024px) 340px, 340px"
              />
            </div>
            <figcaption className="sr-only">{t('figure_caption', { siteName })}</figcaption>
          </figure>
        </div>
      </Container>
    </section>
  );
}
