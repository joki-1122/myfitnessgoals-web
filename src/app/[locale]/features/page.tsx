import { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Container } from '@/components/landing/Container';
import { Benefits } from '@/components/landing/Benefits/Benefits';
import { Stats } from '@/components/landing/Stats';
import { CTA } from '@/components/landing/CTA';
import { routing } from '@/i18n/routing';
import { siteDetails } from '@/data/landing/siteDetails';
import { buildHreflangLanguages } from '@/lib/hreflang';
import { localePrefix, ogLocale } from '@/lib/locale-path';

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Metadata.pages.features' });
  const title = t('title');
  const description = t('description');
  const previewImage = `${siteDetails.siteUrl}${localePrefix(locale)}/opengraph-image`;

  return {
    title,
    description,
    alternates: {
      canonical: `${siteDetails.siteUrl}${localePrefix(locale)}/features`,
      languages: buildHreflangLanguages(
        (lang) => `${siteDetails.siteUrl}${localePrefix(lang)}/features`,
      ),
    },
    openGraph: {
      locale: ogLocale(locale),
      siteName: siteDetails.siteName,
      title,
      description,
      url: `${siteDetails.siteUrl}${localePrefix(locale)}/features`,
      images: [{ url: previewImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [previewImage],
    },
  };
}

export default async function FeaturesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Landing.benefits' });
  const metaT = await getTranslations({ locale, namespace: 'Metadata.pages.features' });

  const featuresUrl = `${siteDetails.siteUrl}${localePrefix(locale)}/features`;
  const isHr = locale === 'hr';
  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${featuresUrl}#webpage`,
    name: metaT('title'),
    description: metaT('description'),
    url: featuresUrl,
    inLanguage: locale,
    isPartOf: { '@id': `${siteDetails.siteUrl}/#website` },
    about: { '@id': `${siteDetails.siteUrl}/#software` },
    mainEntity: { '@id': `${siteDetails.siteUrl}/#software` },
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${featuresUrl}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: isHr ? 'Početna' : 'Home',
        item: `${siteDetails.siteUrl}${localePrefix(locale)}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: isHr ? 'Značajke' : 'Features',
        item: featuresUrl,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Header locale={locale} />
      <main className="pt-28 pb-20 bg-background min-h-screen">
        <Container>
          <div className="max-w-3xl mx-auto text-center mb-16">
            <h1 className="text-[40px] md:text-[48px] tracking-tight font-[family-name:var(--font-display)] text-foreground mb-4">
              {t('title')}
            </h1>
            <p className="text-lg text-muted-foreground">{t('subtitle')}</p>
          </div>
        </Container>
        <Stats locale={locale} />
        <Benefits locale={locale} />
        <CTA locale={locale} />
      </main>
      <Footer locale={locale} />
    </>
  );
}
