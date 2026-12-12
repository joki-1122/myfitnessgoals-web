import { Metadata } from 'next';
import type { ComponentProps } from 'react';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Container } from '@/components/landing/Container';
import { Link, Locale, routing } from '@/i18n/routing';
import { siteDetails } from '@/data/landing/siteDetails';
import {
  getSeoToolBySlug,
  getSeoToolFeatureList,
  getSeoToolPath,
  getSeoToolsIndexPath,
  seoTools,
} from '@/data/tools';
import { SeoCalculator } from '@/components/marketing/SeoCalculator';
import { FAQClient } from '@/components/landing/FAQClient';
import { buildHreflangLanguages } from '@/lib/hreflang';
import { localePrefix, ogLocale } from '@/lib/locale-path';

type Section = {
  heading: string;
  body: string;
};

type FaqItem = {
  question: string;
  answer: string;
};

type Props = {
  params: Promise<{ locale: Locale; slug: string }>;
};

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return seoTools.flatMap((tool) =>
    routing.locales.map((locale) => ({
      locale,
      slug: tool.slugs[locale],
    })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const tool = getSeoToolBySlug(locale, slug);

  if (!tool) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: `Tools.pages.${tool.id}` });
  const canonical = `${siteDetails.siteUrl}${getSeoToolPath(locale, tool)}`;
  const previewImage = `${siteDetails.siteUrl}${getSeoToolsIndexPath(locale)}/opengraph-image`;

  return {
    title: t('meta_title'),
    description: t('meta_description'),
    alternates: {
      canonical,
      languages: buildHreflangLanguages(
        (lang) => `${siteDetails.siteUrl}${getSeoToolPath(lang, tool)}`,
      ),
    },
    openGraph: {
      locale: ogLocale(locale),
      siteName: siteDetails.siteName,
      title: t('meta_title'),
      description: t('meta_description'),
      url: canonical,
      type: 'website',
      images: [
        {
          url: previewImage,
          width: 1200,
          height: 630,
          alt: t('meta_title'),
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('meta_title'),
      description: t('meta_description'),
      images: [previewImage],
    },
  };
}

export default async function ToolPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const tool = getSeoToolBySlug(locale, slug);

  if (!tool) {
    notFound();
  }

  const [t, calculatorT, toolsT] = await Promise.all([
    getTranslations({ locale, namespace: `Tools.pages.${tool.id}` }),
    getTranslations({ locale, namespace: 'Tools.calculator' }),
    getTranslations({ locale, namespace: 'Tools.pages' }),
  ]);
  const sections = t.raw('sections') as Section[];
  const calculatorLabels = calculatorT.raw('labels') as ComponentProps<
    typeof SeoCalculator
  >['labels'];
  const guideSections = t.raw('guide_sections') as Section[];
  const faqs = t.raw('faqs') as FaqItem[];
  const canonical = `${siteDetails.siteUrl}${getSeoToolPath(locale, tool)}`;

  const otherTools = seoTools.filter((t) => t.id !== tool.id);

  const pageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${canonical}#webpage`,
    name: t('meta_title'),
    description: t('meta_description'),
    url: canonical,
    inLanguage: locale,
    isAccessibleForFree: true,
    isPartOf: {
      '@type': 'WebSite',
      name: siteDetails.siteName,
      url: `${siteDetails.siteUrl}${localePrefix(locale)}`,
    },
    mainEntity: {
      '@id': `${canonical}#calculator`,
    },
  };
  const calculatorSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${canonical}#calculator`,
    name: t('h1'),
    description: t('meta_description'),
    url: canonical,
    applicationCategory: 'HealthApplication',
    operatingSystem: 'Web',
    browserRequirements: 'Requires JavaScript. Requires HTML5.',
    isAccessibleForFree: true,
    inLanguage: locale,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EUR',
    },
    featureList: getSeoToolFeatureList(tool, locale),
    isPartOf: {
      '@type': 'WebSite',
      name: siteDetails.siteName,
      url: `${siteDetails.siteUrl}${localePrefix(locale)}`,
    },
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${canonical}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: siteDetails.siteName,
        item: `${siteDetails.siteUrl}${localePrefix(locale)}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: t('tools_label'),
        item: `${siteDetails.siteUrl}${getSeoToolsIndexPath(locale)}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: t('h1'),
        item: canonical,
      },
    ],
  };
  const faqSchema =
    faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          '@id': `${canonical}#faq`,
          mainEntity: faqs.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        }
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(calculatorSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}
      <Header
        locale={locale}
        languageSwitcherTargets={{
          en: getSeoToolPath('en', tool),
          hr: getSeoToolPath('hr', tool),
        }}
      />
      <main className="min-h-screen bg-background pt-28 pb-20">
        <Container>
          <nav className="mb-8 text-sm text-muted-foreground" aria-label={t('breadcrumb_label')}>
            <Link
              href={getSeoToolsIndexPath(locale).replace(`/${locale}`, '')}
              className="hover:text-primary"
            >
              {t('tools_label')}
            </Link>
            <span className="mx-2">/</span>
            <span className="text-foreground">{t('h1')}</span>
          </nav>

          <div className="mx-auto max-w-4xl text-center">
            <span className="inline-flex rounded-full border border-primary/20 bg-primary/10 px-4 py-1 text-sm font-normal text-primary">
              {t('eyebrow')}
            </span>
            <h1 className="mt-6 text-[40px] font-light tracking-tight text-foreground md:text-[48px]">
              {t('h1')}
            </h1>
            <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">
              {t('lead')}
            </p>
          </div>

          <div className="mx-auto mt-12 max-w-4xl">
            <SeoCalculator toolId={tool.id} locale={locale} labels={calculatorLabels} />
          </div>

          <div className="mx-auto mt-14 grid max-w-5xl gap-6 md:grid-cols-3">
            {sections.map((section) => (
              <article
                key={section.heading}
                className="rounded-lg bg-card border border-border p-7"
              >
                <h2 className="text-2xl font-light text-foreground">{section.heading}</h2>
                <p className="mt-4 leading-7 text-muted-foreground">{section.body}</p>
              </article>
            ))}
          </div>

          {/* Guide Sections */}
          {guideSections.length > 0 && (
            <div className="mx-auto mt-14 max-w-3xl space-y-12">
              {guideSections.map((section) => (
                <article key={section.heading}>
                  <h2 className="text-2xl font-light text-foreground">{section.heading}</h2>
                  <p className="mt-4 leading-8 text-muted-foreground">{section.body}</p>
                </article>
              ))}
            </div>
          )}

          {/* FAQs */}
          {faqs.length > 0 && (
            <div className="mx-auto mt-14 max-w-3xl">
              <h2 className="text-[32px] font-light tracking-tight text-foreground">
                {t('faq_title')}
              </h2>
              <div className="mt-8">
                <FAQClient items={faqs} />
              </div>
            </div>
          )}

          {/* Related Tools */}
          {otherTools.length > 0 && (
            <div className="mx-auto mt-14 max-w-3xl">
              <h2 className="text-[32px] font-light tracking-tight text-foreground">
                {t('related_tools_title')}
              </h2>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {otherTools.map((otherTool) => {
                  const toolId = otherTool.id as keyof typeof toolsT;
                  return (
                    <Link
                      key={otherTool.id}
                      href={getSeoToolPath(locale, otherTool).replace(`/${locale}`, '')}
                      className="rounded-lg border border-border bg-card p-6 transition-colors hover:bg-secondary"
                    >
                      <h3 className="font-light text-foreground">{toolsT(`${toolId}.h1`)}</h3>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        {toolsT(`${toolId}.lead`)}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </Container>
      </main>
      <Footer locale={locale} />
    </>
  );
}
