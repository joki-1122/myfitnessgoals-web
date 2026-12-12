import { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Container } from '@/components/landing/Container';
import { Contact } from '@/components/landing/Contact';
import { FAQ } from '@/components/landing/FAQ';
import { routing } from '@/i18n/routing';
import { siteDetails } from '@/data/landing/siteDetails';
import { buildHreflangLanguages } from '@/lib/hreflang';
import { localePrefix, ogLocale } from '@/lib/locale-path';

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Metadata.pages.contact' });
  const title = t('title');
  const description = t('description');
  const previewImage = `${siteDetails.siteUrl}${localePrefix(locale)}/opengraph-image`;
  const contactUrl = `${siteDetails.siteUrl}${localePrefix(locale)}/contact`;

  return {
    title,
    description,
    alternates: {
      canonical: contactUrl,
      languages: buildHreflangLanguages(
        (lang) => `${siteDetails.siteUrl}${localePrefix(lang)}/contact`,
      ),
    },
    openGraph: {
      locale: ogLocale(locale),
      siteName: siteDetails.siteName,
      title,
      description,
      url: contactUrl,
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

export default async function ContactPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Landing.contact' });

  const contactUrl = `${siteDetails.siteUrl}${localePrefix(locale)}/contact`;
  const isHr = locale === 'hr';
  const contactSchema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    '@id': `${contactUrl}#contactpage`,
    name: t('title'),
    url: contactUrl,
    inLanguage: locale,
    isPartOf: { '@id': `${siteDetails.siteUrl}/#website` },
    // Link to the Organization node declared on the home page so search engines
    // treat them as the same entity rather than two separate orgs.
    mainEntity: { '@id': `${siteDetails.siteUrl}/#organization` },
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${contactUrl}#breadcrumb`,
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
        name: isHr ? 'Kontakt' : 'Contact',
        item: contactUrl,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactSchema) }}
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
        <Contact locale={locale} />
        <FAQ locale={locale} />
      </main>
      <Footer locale={locale} />
    </>
  );
}
