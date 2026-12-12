import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Container } from '@/components/landing/Container';
import { siteDetails } from '@/data/landing/siteDetails';
import { buildHreflangLanguages } from '@/lib/hreflang';
import { localePrefix, ogLocale } from '@/lib/locale-path';
import { Metadata } from 'next';
import { DeleteAccountClient } from './_components/delete-account-client';

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'DeleteAccount' });

  const title = `${t('meta_title')} | ${siteDetails.siteName}`;
  const description = t('meta_description');

  return {
    title,
    description,
    robots: {
      index: false,
      follow: false,
      googleBot: {
        index: false,
        follow: false,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    alternates: {
      canonical: `${siteDetails.siteUrl}${localePrefix(locale)}/delete-account`,
      languages: buildHreflangLanguages(
        (lang) => `${siteDetails.siteUrl}${localePrefix(lang)}/delete-account`,
      ),
    },
    openGraph: {
      locale: ogLocale(locale),
      siteName: siteDetails.siteName,
      title,
      description,
      url: `${siteDetails.siteUrl}${localePrefix(locale)}/delete-account`,
    },
  };
}

export default async function DeleteAccountPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('DeleteAccount');

  return (
    <>
      <Header locale={locale} />
      <main className="min-h-screen bg-background">
        {/* Hero Section */}
        <div className="relative overflow-hidden border-b border-border">
          {/* Background Effects */}
          <div className="absolute inset-0 bg-gradient-to-br from-error/5 via-background to-warning/5" />
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-error/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-warning/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3" />
          <div
            className="absolute inset-0 opacity-[0.015] dark:opacity-[0.03]"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
              backgroundSize: '32px 32px',
            }}
          />

          <Container>
            <div className="relative pt-28 pb-16 sm:pt-32 sm:pb-20">
              <div className="max-w-2xl mx-auto text-center space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-error/10 border border-error/30">
                  <svg
                    className="w-3.5 h-3.5 text-error"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 6h18" />
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                  </svg>
                  <span className="text-xs font-normal text-error uppercase tracking-wide">
                    {t('meta_title')}
                  </span>
                </div>
                <h1 className="text-[32px] sm:text-[40px] lg:text-[48px] tracking-tight font-[family-name:var(--font-display)] text-foreground">
                  {t('page_title')}
                </h1>
                <p className="text-base sm:text-lg text-muted-foreground max-w-lg mx-auto leading-relaxed">
                  {t('page_intro')}
                </p>
              </div>
            </div>
          </Container>
        </div>

        <Container>
          <div className="max-w-4xl mx-auto py-12 sm:py-16 space-y-12 sm:space-y-16">
            {/* Info Cards — Two Column */}
            <div className="grid sm:grid-cols-2 gap-5 sm:gap-6">
              {/* Permanently Deleted Card */}
              <div className="relative group rounded-lg border border-error/30 bg-gradient-to-br from-error/10 to-background p-6 overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-error/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
                <div className="relative space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-error/10 flex items-center justify-center">
                      <svg
                        className="w-5 h-5 text-error"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 6h18" />
                        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        <line x1="10" x2="10" y1="11" y2="17" />
                        <line x1="14" x2="14" y1="11" y2="17" />
                      </svg>
                    </div>
                    <h2 className="text-lg font-light text-foreground">
                      {t('info_deleted_title')}
                    </h2>
                  </div>
                  <ul className="space-y-3">
                    {[
                      { key: 'info_deleted_email' as const, icon: 'mail' },
                      { key: 'info_deleted_name' as const, icon: 'user' },
                      { key: 'info_deleted_password' as const, icon: 'lock' },
                      { key: 'info_deleted_payment' as const, icon: 'card' },
                      { key: 'info_deleted_push' as const, icon: 'bell' },
                      { key: 'info_deleted_messages' as const, icon: 'message' },
                      { key: 'info_deleted_images' as const, icon: 'image' },
                      { key: 'info_deleted_physical' as const, icon: 'body' },
                      { key: 'info_deleted_subscription' as const, icon: 'card' },
                    ].map((item) => (
                      <li key={item.key} className="flex items-start gap-3">
                        <span className="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full bg-error/10 flex items-center justify-center">
                          <svg
                            className="w-3 h-3 text-error"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <line x1="18" x2="6" y1="6" y2="18" />
                            <line x1="6" x2="18" y1="6" y2="18" />
                          </svg>
                        </span>
                        <span className="text-sm text-muted-foreground leading-relaxed">
                          {t(item.key)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Retained (Anonymized) Card */}
              <div className="relative group rounded-lg border border-info/30 bg-gradient-to-br from-info/10 to-background p-6 overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-info/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
                <div className="relative space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-info/10 flex items-center justify-center">
                      <svg
                        className="w-5 h-5 text-info"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect width="18" height="18" x="3" y="3" rx="2" />
                        <path d="M3 9h18" />
                        <path d="M9 21V9" />
                      </svg>
                    </div>
                    <h2 className="text-lg font-light text-foreground">
                      {t('info_retained_title')}
                    </h2>
                  </div>
                  <ul className="space-y-3">
                    {[
                      'info_retained_workout' as const,
                      'info_retained_contracts' as const,
                      'info_retained_routines' as const,
                    ].map((key) => (
                      <li key={key} className="flex items-start gap-3">
                        <span className="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full bg-info/10 flex items-center justify-center">
                          <svg
                            className="w-3 h-3 text-info"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        </span>
                        <span className="text-sm text-muted-foreground leading-relaxed">
                          {t(key)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Bottom Info Row */}
            <div className="grid sm:grid-cols-2 gap-5 sm:gap-6">
              <div className="flex gap-4 items-start p-5 rounded-lg bg-muted/50 dark:bg-muted/20 border border-border/60">
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                  <svg
                    className="w-5 h-5 text-warning"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-light text-foreground mb-1">
                    {t('info_processing_title')}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t('info_processing_text')}
                  </p>
                </div>
              </div>
              <div className="flex gap-4 items-start p-5 rounded-lg bg-muted/50 dark:bg-muted/20 border border-border/60">
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                  <svg
                    className="w-5 h-5 text-muted-foreground"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 16v-4" />
                    <path d="M12 8h.01" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-light text-foreground mb-1">
                    {t('info_after_title')}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t('info_after_text')}
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Section */}
            <div className="relative">
              <div className="absolute inset-0 rounded-lg bg-gradient-to-b from-muted/30 to-muted/60 dark:from-muted/10 dark:to-muted/20 -m-1" />
              <div className="relative bg-background rounded-lg border border-border shadow-subtle p-6">
                <DeleteAccountClient />
              </div>
            </div>
          </div>
        </Container>
      </main>
      <Footer locale={locale} />
    </>
  );
}
