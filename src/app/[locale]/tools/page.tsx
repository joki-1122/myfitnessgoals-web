import { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Container } from '@/components/landing/Container';
import { Link, Locale, routing } from '@/i18n/routing';
import { siteDetails } from '@/data/landing/siteDetails';
import { getSeoToolPath, getSeoToolsIndexPath, seoTools } from '@/data/tools';
import { buildHreflangLanguages } from '@/lib/hreflang';
import { localePrefix, ogLocale } from '@/lib/locale-path';

type Section = {
  heading: string;
  body: string;
};

type Props = {
  params: Promise<{ locale: Locale }>;
};

export const dynamic = 'force-static';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Tools.index' });
  const pagePath = getSeoToolsIndexPath(locale);
  const pageUrl = `${siteDetails.siteUrl}${pagePath}`;
  const previewImage = `${pageUrl}/opengraph-image`;

  return {
    title: t('meta_title'),
    description: t('meta_description'),
    alternates: {
      canonical: pageUrl,
      languages: buildHreflangLanguages(
        (lang) => `${siteDetails.siteUrl}${getSeoToolsIndexPath(lang)}`,
      ),
    },
    openGraph: {
      locale: ogLocale(locale),
      siteName: siteDetails.siteName,
      title: t('meta_title'),
      description: t('meta_description'),
      url: pageUrl,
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

export default async function ToolsIndexPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, commonT] = await Promise.all([
    getTranslations({ locale, namespace: 'Tools.index' }),
    getTranslations({ locale, namespace: 'Tools.common' }),
  ]);
  const sections = t.raw('sections') as Section[];
  const pageUrl = `${siteDetails.siteUrl}${getSeoToolsIndexPath(locale)}`;
  const toolItems = seoTools.map((tool, index) => ({
    id: tool.id,
    position: index + 1,
    title: commonT(`${tool.id}.title`),
    description: commonT(`${tool.id}.description`),
    path: getSeoToolPath(locale, tool),
    url: `${siteDetails.siteUrl}${getSeoToolPath(locale, tool)}`,
  }));

  const pageSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${pageUrl}#webpage`,
    name: t('meta_title'),
    description: t('meta_description'),
    url: pageUrl,
    inLanguage: locale,
    isAccessibleForFree: true,
    isPartOf: {
      '@type': 'WebSite',
      name: siteDetails.siteName,
      url: `${siteDetails.siteUrl}${localePrefix(locale)}`,
    },
    breadcrumb: {
      '@id': `${pageUrl}#breadcrumb`,
    },
    mainEntity: {
      '@id': `${pageUrl}#tools`,
    },
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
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
        name: t('breadcrumb_label'),
        item: `${siteDetails.siteUrl}${getSeoToolsIndexPath(locale)}`,
      },
    ],
  };
  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${pageUrl}#tools`,
    name: t('h1'),
    itemListElement: toolItems.map((tool) => ({
      '@type': 'ListItem',
      position: tool.position,
      url: tool.url,
      name: tool.title,
      description: tool.description,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />
      <Header
        locale={locale}
        languageSwitcherTargets={Object.fromEntries(
          routing.locales.map((lang) => [lang, getSeoToolsIndexPath(lang)]),
        )}
      />
      <main className="min-h-screen bg-background pt-28 pb-20">
        <Container>
          <div className="mx-auto max-w-4xl text-center">
            <span className="inline-flex rounded-full border border-primary/20 bg-primary/10 px-4 py-1 text-sm font-normal text-primary">
              {t('eyebrow')}
            </span>
            <h1 className="mt-6 text-[40px] font-[family-name:var(--font-display)] tracking-tight text-foreground md:text-[48px]">
              {t('h1')}
            </h1>
            <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">
              {t('lead')}
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {toolItems.map((tool) => (
              <article
                key={tool.id}
                className="flex h-full flex-col rounded-lg border border-border bg-card p-6 shadow-subtle"
              >
                <p className="text-sm font-normal uppercase tracking-wider text-primary">
                  {commonT('free_tool')}
                </p>
                <h2 className="mt-4 text-[22px] font-light tracking-tight text-foreground">
                  {tool.title}
                </h2>
                <p className="mt-4 leading-7 text-muted-foreground">{tool.description}</p>
                <Link
                  href={tool.path.replace(`/${locale}`, '')}
                  className="mt-auto inline-flex pt-6 font-normal text-primary hover:text-primary-hover"
                >
                  {commonT('open_tool')}
                </Link>
              </article>
            ))}
          </div>

          {sections.length > 0 && (
            <div className="mx-auto mt-16 grid max-w-5xl gap-6 md:grid-cols-2">
              {sections.map((section) => (
                <article
                  key={section.heading}
                  className="rounded-lg bg-card border border-border p-6"
                >
                  <h2 className="text-2xl font-light text-foreground">{section.heading}</h2>
                  <p className="mt-4 leading-8 text-muted-foreground">{section.body}</p>
                </article>
              ))}
            </div>
          )}
        </Container>
      </main>
      <Footer locale={locale} />
    </>
  );
}
