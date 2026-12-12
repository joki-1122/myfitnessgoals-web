import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { siteDetails } from '@/data/landing/siteDetails';
import { Container } from './Container';
import { Section } from './Section';

interface CTAProps {
  locale: string;
}

export async function CTA({ locale }: CTAProps) {
  const t = await getTranslations({ locale, namespace: 'Landing.cta' });
  const siteName = siteDetails.siteName;

  return (
    <Section
      className="relative overflow-hidden bg-cta-gradient text-white"
      aria-labelledby="cta-heading"
    >
      <div className="absolute inset-x-0 top-0 h-px bg-white/20" aria-hidden="true" />
      <Container>
        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <div
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-normal backdrop-blur-sm"
            role="status"
            aria-label={t('badge_aria', { siteName })}
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-accent opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-teal-accent" />
            </span>
            {t('badge')}
          </div>
          <h2
            id="cta-heading"
            className="mb-6 font-display text-3xl leading-tight md:text-4xl lg:text-5xl"
          >
            {t('heading_line1')}
            <br />
            <span className="text-teal-accent">{t('heading_line2')}</span>
          </h2>
          <p className="mx-auto mb-10 max-w-2xl text-base font-light leading-7 text-white/80 md:text-lg">
            {t('description')}
          </p>
          <nav
            className="flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap"
            aria-label={t('nav_aria')}
          >
            <a
              href={siteDetails.appStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              role="button"
              className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-base font-normal text-[#0b3554] shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-card"
              aria-label={t('button_app_store_aria', { siteName })}
              title={t('button_app_store_title', { siteName })}
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
              </svg>
              {t('button_app_store')}
            </a>
            <a
              href={siteDetails.playStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              role="button"
              className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-base font-normal text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20"
              aria-label={t('button_play_store_aria', { siteName })}
              title={t('button_play_store_title', { siteName })}
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M3,20.5V3.5C3,2.91 3.34,2.39 3.84,2.15L13.69,12L3.84,21.85C3.34,21.6 3,21.09 3,20.5M16.81,15.12L6.05,21.34L14.54,12.85L16.81,15.12M20.16,10.81C20.5,11.08 20.75,11.5 20.75,12C20.75,12.5 20.53,12.9 20.18,13.18L17.89,14.5L15.39,12L17.89,9.5L20.16,10.81M6.05,2.66L16.81,8.88L14.54,11.15L6.05,2.66Z" />
              </svg>
              {t('button_play_store')}
            </a>
            <a
              href="#contact"
              role="button"
              className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-base font-normal text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20"
              aria-label={t('button_contact_aria', { siteName })}
              title={t('button_contact_title', { siteName })}
            >
              {t('button_contact')}
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </a>
          </nav>
        </div>
      </Container>
    </Section>
  );
}
