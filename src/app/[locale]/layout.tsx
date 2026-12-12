import '../globals.css';
import { ReactNode } from 'react';
import type { Viewport } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider, type AbstractIntlMessages } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing, Locale } from '@/i18n/routing';
import { AppDocumentBody, appMetadata } from '../app-shell';
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics';
import { AnalyticsProvider } from '@/components/analytics/AnalyticsProvider';
import { siteDetails } from '@/data/landing/siteDetails';

const CLIENT_MESSAGE_NAMESPACES = [
  'TrainerProfile',
  'DeleteAccount',
  'Login',
  'Register',
  'ConfirmEmail',
  'ForgotPassword',
  'ResetPassword',
  'Invite',
  'UI',
];

type Props = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const metadata = appMetadata;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;

  // Validate locale
  if (!routing.locales.includes(locale as Locale)) {
    notFound();
  }

  // Enable static rendering
  setRequestLocale(locale);

  const messages = (await import(`../../../messages/${locale}.json`)).default;
  const clientMessages = Object.fromEntries(
    Object.entries(messages).filter(([key]) => CLIENT_MESSAGE_NAMESPACES.includes(key)),
  ) as AbstractIntlMessages;

  const metadataT = await getTranslations({ locale, namespace: 'Metadata' });
  const localizedDescription = metadataT('description');

  // Site-wide Organization + WebSite JSON-LD. Uses @id values so that the
  // home page's SoftwareApplication (`#software`) and per-page WebPage nodes
  // can reference the same entities without duplication.
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${siteDetails.siteUrl}/#organization`,
    name: siteDetails.siteName,
    alternateName: ['My Fitness Goals', 'MyFitnessGoals app'],
    url: siteDetails.siteUrl,
    logo: `${siteDetails.siteUrl}${siteDetails.logoUrl}`,
    description: localizedDescription,
    foundingDate: '2024',
    sameAs: [siteDetails.appStoreUrl, siteDetails.playStoreUrl],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: 'support@myfitnessgoals.app',
      availableLanguage: ['English', 'Croatian'],
    },
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteDetails.siteUrl}/#website`,
    name: siteDetails.siteName,
    alternateName: ['My Fitness Goals', 'MyFitnessGoals app'],
    url: siteDetails.siteUrl,
    description: localizedDescription,
    inLanguage: [...routing.locales],
    publisher: { '@id': `${siteDetails.siteUrl}/#organization` },
  };

  return (
    <html lang={locale} suppressHydrationWarning>
      <GoogleAnalytics />
      <AppDocumentBody>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <AnalyticsProvider />
        <NextIntlClientProvider locale={locale} messages={clientMessages}>
          {children}
        </NextIntlClientProvider>
      </AppDocumentBody>
    </html>
  );
}
