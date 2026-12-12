import { getTranslations } from 'next-intl/server';
import { siteDetails } from '@/data/landing/siteDetails';
import { localePrefix } from '@/lib/locale-path';

interface JsonLdProps {
  locale: string;
}

export async function JsonLd({ locale }: JsonLdProps) {
  const metadataT = await getTranslations({ locale, namespace: 'Metadata' });
  const localizedUrl = `${siteDetails.siteUrl}${localePrefix(locale)}`;
  const isHr = locale === 'hr';
  const localizedDescription = metadataT('description');
  const softwareFeatures = isHr
    ? [
        'Praćenje treninga',
        'Planiranje rutina',
        'Praćenje napretka',
        'Upravljanje klijentima',
        'Biblioteka vježbi',
        'Postavljanje ciljeva',
      ]
    : [
        'Workout tracking',
        'Routine planning',
        'Progress monitoring',
        'Client management',
        'Exercise library',
        'Goal setting',
      ];

  // Software application schema with localized copy.
  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${siteDetails.siteUrl}/#software`,
    name: siteDetails.siteName,
    description: localizedDescription,
    url: localizedUrl,
    image: `${siteDetails.siteUrl}/images/mfg-logo.png`,
    screenshot: `${siteDetails.siteUrl}/images/mobile-app-dashboard.png`,
    downloadUrl: [siteDetails.appStoreUrl, siteDetails.playStoreUrl],
    installUrl: [siteDetails.appStoreUrl, siteDetails.playStoreUrl],
    operatingSystem: 'iOS, Android, Web',
    applicationCategory: 'HealthApplication',
    applicationSubCategory: isHr
      ? 'Praćenje treninga i planiranje rutina'
      : 'Workout tracking and training planning',
    inLanguage: locale,
    featureList: softwareFeatures,
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EUR',
    },
  };

  // Web page schema for the localized landing page.
  // Reference the SoftwareApplication / WebSite via @id so Google treats them as
  // the same entity declared above — not separate nodes missing required fields.
  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${localizedUrl}#webpage`,
    name: metadataT('title'),
    description: localizedDescription,
    url: localizedUrl,
    inLanguage: locale,
    isPartOf: { '@id': `${siteDetails.siteUrl}/#website` },
    about: { '@id': `${siteDetails.siteUrl}/#software` },
    mainEntity: { '@id': `${siteDetails.siteUrl}/#software` },
  };

  // Single-step breadcrumb for the home page.
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${localizedUrl}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: isHr ? 'Početna' : 'Home',
        item: localizedUrl,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
    </>
  );
}
