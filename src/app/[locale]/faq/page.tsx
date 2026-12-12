import { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Container } from '@/components/landing/Container';
import { FAQ } from '@/components/landing/FAQ';
import { Contact } from '@/components/landing/Contact';
import { routing } from '@/i18n/routing';
import { siteDetails } from '@/data/landing/siteDetails';
import { buildHreflangLanguages } from '@/lib/hreflang';
import { localePrefix, ogLocale } from '@/lib/locale-path';

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Metadata.pages.faq' });
  const title = t('title');
  const description = t('description');
  const previewImage = `${siteDetails.siteUrl}${localePrefix(locale)}/opengraph-image`;
  const faqUrl = `${siteDetails.siteUrl}${localePrefix(locale)}/faq`;

  return {
    title,
    description,
    alternates: {
      canonical: faqUrl,
      languages: buildHreflangLanguages(
        (lang) => `${siteDetails.siteUrl}${localePrefix(lang)}/faq`,
      ),
    },
    openGraph: {
      locale: ogLocale(locale),
      siteName: siteDetails.siteName,
      title,
      description,
      url: faqUrl,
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

export default async function FaqPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Landing.faq' });

  const faqUrl = `${siteDetails.siteUrl}${localePrefix(locale)}/faq`;
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${faqUrl}#faq`,
    url: faqUrl,
    inLanguage: locale,
    isPartOf: { '@id': `${siteDetails.siteUrl}/#website` },
    mainEntity: [
      { question: t('q1'), answer: t('a1') },
      { question: t('q2'), answer: t('a2') },
      { question: t('q3'), answer: t('a3') },
      { question: t('q4'), answer: t('a4') },
      { question: t('q5'), answer: t('a5') },
      { question: t('q6'), answer: t('a6') },
    ].map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${faqUrl}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: locale === 'hr' ? 'Početna' : 'Home',
        item: `${siteDetails.siteUrl}${localePrefix(locale)}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: locale === 'hr' ? 'Česta pitanja' : 'FAQ',
        item: faqUrl,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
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
        <FAQ locale={locale} showTitle={false} />
        <Contact locale={locale} />
      </main>
      <Footer locale={locale} />
    </>
  );
}
