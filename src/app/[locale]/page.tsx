import { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Hero } from '@/components/landing/Hero';
import { Stats } from '@/components/landing/Stats';
import { Benefits } from '@/components/landing/Benefits/Benefits';
import { Testimonials } from '@/components/landing/Testimonials';
import { SeoResources } from '@/components/landing/SeoResources';
import { FAQ } from '@/components/landing/FAQ';
import { Contact } from '@/components/landing/Contact';
import { CTA } from '@/components/landing/CTA';
import { JsonLd } from '@/components/landing/JsonLd';
import { routing } from '@/i18n/routing';
import { siteDetails } from '@/data/landing/siteDetails';
import { buildHreflangLanguages } from '@/lib/hreflang';
import { localePrefix, ogLocale } from '@/lib/locale-path';

type Props = {
  params: Promise<{ locale: string }>;
};

export const dynamic = 'force-static';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Metadata' });
  const pageT = await getTranslations({ locale, namespace: 'Metadata.pages.home' });

  // Page title runs through the layout template ("%s | MyFitnessGoals"), so
  // we use a short brand-free string here. Description/keywords stay on the
  // root Metadata namespace.
  const title = pageT('title');
  const description = pageT('description');
  const keywords = t('keywords');
  const pageUrl = `${siteDetails.siteUrl}${localePrefix(locale)}`;
  const previewImage = `${pageUrl}/opengraph-image`;

  return {
    title,
    description,
    keywords,
    applicationName: siteDetails.siteName,
    authors: [{ name: 'Your Company', url: 'https://example.com' }],
    category: 'fitness',
    // Icons inherited from the root layout, which lets Next.js auto-emit
    // from `src/app/icon.png` and `src/app/apple-icon.png` (tightly-cropped
    // mark). Overriding here previously forced `/images/mfg-logo.png` —
    // a 1024x1024 image where the mark only fills ~30% of the canvas, so
    // Google's 32x32 favicon ended up with a tiny mark inside a sea of
    // white. See src/app/app-shell.tsx for the full rationale.
    alternates: {
      canonical: pageUrl,
      languages: buildHreflangLanguages((lang) => `${siteDetails.siteUrl}${localePrefix(lang)}`),
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    openGraph: {
      title,
      description,
      url: pageUrl,
      siteName: siteDetails.siteName,
      images: [
        {
          url: previewImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      type: 'website',
      locale: ogLocale(locale),
      alternateLocale: ogLocale(locale === 'hr' ? 'en' : 'hr'),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [previewImage],
    },
  };
}

export default async function LandingPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <JsonLd locale={locale} />
      <Header locale={locale} />
      <main id="main-content" role="main">
        <Hero locale={locale} />
        <Stats locale={locale} />
        <Benefits locale={locale} />
        <Testimonials locale={locale} />
        <SeoResources locale={locale} />
        <FAQ locale={locale} />
        <CTA locale={locale} />
        <Contact locale={locale} />
      </main>
      <Footer locale={locale} />
    </>
  );
}
