import { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Container } from '@/components/landing/Container';
import { CTA } from '@/components/landing/CTA';
import { Link, Locale, routing } from '@/i18n/routing';
import { siteDetails } from '@/data/landing/siteDetails';
import { getSeoPageBySlug, getSeoPagePath, seoPages, type SeoPageId } from '@/data/seo-pages';
import { buildHreflangLanguages } from '@/lib/hreflang';
import { localePrefix, ogLocale } from '@/lib/locale-path';

// Service-shaped pages pitch a SaaS/coaching service to trainers. The rest
// are guide/feature pages aimed at athletes, which read better as Article.
// NOTE: 'client-invoicing' belongs here when the trainer→client invoicing
// landing is re-enabled in src/data/seo-pages.ts.
const SERVICE_PAGE_IDS: ReadonlySet<SeoPageId> = new Set([
  'personal-trainer-software',
  'client-progress-tracking',
  'online-coaching-platform',
  'find-personal-trainer',
]);

type Section = {
  heading: string;
  body: string;
};

type FaqItem = {
  question: string;
  answer: string;
};

type HowItWorksStep = {
  step: string;
  title: string;
  description: string;
};

type RelatedSeoPage = {
  id: string;
  path: string;
  url: string;
  title: string;
  description: string;
};

type Props = {
  params: Promise<{ locale: Locale; marketingSlug: string }>;
};

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return seoPages.flatMap((page) =>
    routing.locales.map((locale) => ({
      locale,
      marketingSlug: page.slugs[locale],
    })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, marketingSlug } = await params;
  const page = getSeoPageBySlug(locale, marketingSlug);

  if (!page) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: `Marketing.pages.${page.id}` });
  const canonical = `${siteDetails.siteUrl}${getSeoPagePath(locale, page)}`;
  const previewImage = `${canonical}/opengraph-image`;

  return {
    title: t('meta_title'),
    description: t('meta_description'),
    alternates: {
      canonical,
      languages: buildHreflangLanguages(
        (lang) => `${siteDetails.siteUrl}${getSeoPagePath(lang, page)}`,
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

export default async function MarketingSeoPage({ params }: Props) {
  const { locale, marketingSlug } = await params;
  setRequestLocale(locale);

  const page = getSeoPageBySlug(locale, marketingSlug);

  if (!page) {
    notFound();
  }

  const [t, commonT] = await Promise.all([
    getTranslations({ locale, namespace: `Marketing.pages.${page.id}` }),
    getTranslations({ locale, namespace: 'Marketing.common' }),
  ]);
  const bullets = t.raw('bullets') as string[];
  const sections = t.raw('sections') as Section[];
  const faqs = t.raw('faqs') as FaqItem[];
  const howItWorks = t.raw('how_it_works') as HowItWorksStep[];
  const useCases = t.raw('use_cases') as string[];
  const detailedSections = t.raw('detailed_sections') as Section[];
  const canonical = `${siteDetails.siteUrl}${getSeoPagePath(locale, page)}`;
  const relatedPages: RelatedSeoPage[] = await Promise.all(
    seoPages
      .filter((relatedPage) => relatedPage.id !== page.id)
      .map(async (relatedPage) => {
        const relatedT = await getTranslations({
          locale,
          namespace: `Marketing.pages.${relatedPage.id}`,
        });
        const path = getSeoPagePath(locale, relatedPage);

        return {
          id: relatedPage.id,
          path: path.replace(`/${locale}`, ''),
          url: `${siteDetails.siteUrl}${path}`,
          title: relatedT('meta_title'),
          description: relatedT('lead'),
        };
      }),
  );
  const proofCards = [
    {
      image: '/images/mobile-app-dashboard.png',
      title: commonT('proof_workout_title'),
      body: commonT('proof_workout_body'),
      alt: commonT('preview_workout_alt'),
    },
    {
      image: '/images/mobile-app-analytics.png',
      title: commonT('proof_progress_title'),
      body: commonT('proof_progress_body'),
      alt: commonT('preview_progress_alt'),
    },
    {
      image: '/images/mobile-app-routine.png',
      title: commonT('proof_trainer_title'),
      body: commonT('proof_trainer_body'),
      alt: commonT('preview_routine_alt'),
    },
  ];
  const trustItems = [
    commonT('trust_privacy'),
    commonT('trust_availability'),
    commonT('trust_localized'),
  ];

  const isServicePage = SERVICE_PAGE_IDS.has(page.id);
  const previewImage = `${canonical}/opengraph-image`;
  const inLanguage = locale === 'hr' ? 'hr-HR' : 'en-US';
  // Both EN and HR pages serve EN + HR audiences, so areaServed stays broad.
  const areaServed = locale === 'hr' ? ['HR', 'Worldwide'] : ['Worldwide'];

  const pageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${canonical}#webpage`,
    name: t('meta_title'),
    description: t('meta_description'),
    url: canonical,
    inLanguage,
    isAccessibleForFree: true,
    isPartOf: { '@id': `${siteDetails.siteUrl}/#website` },
    relatedLink: relatedPages.map((relatedPage) => relatedPage.url),
    // Reference the canonical SoftwareApplication node (declared on the
    // root landing page) rather than re-emitting it here — otherwise Google
    // sees two separate SoftwareApplication entities for the same product.
    about: { '@id': `${siteDetails.siteUrl}/#software` },
  };

  // Per-page schema: Service for trainer-facing offerings, Article for
  // athlete-facing feature/guide pages. Both reference the Organization
  // and WebPage via @id so the entity graph stays consistent.
  const serviceSchema = isServicePage
    ? {
        '@context': 'https://schema.org',
        '@type': 'Service',
        '@id': `${canonical}#service`,
        name: t('meta_title'),
        description: t('meta_description'),
        serviceType: t('schema_subcategory'),
        category: 'Fitness software',
        provider: { '@id': `${siteDetails.siteUrl}/#organization` },
        areaServed,
        availableLanguage: ['en', 'hr'],
        url: canonical,
        mainEntityOfPage: { '@id': `${canonical}#webpage` },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'EUR',
          availability: 'https://schema.org/InStock',
        },
      }
    : null;

  const articleSchema = !isServicePage
    ? {
        '@context': 'https://schema.org',
        '@type': 'Article',
        '@id': `${canonical}#article`,
        headline: t('h1'),
        name: t('meta_title'),
        description: t('meta_description'),
        url: canonical,
        inLanguage,
        image: previewImage,
        author: { '@id': `${siteDetails.siteUrl}/#organization` },
        publisher: { '@id': `${siteDetails.siteUrl}/#organization` },
        about: { '@id': `${siteDetails.siteUrl}/#software` },
        mainEntityOfPage: { '@id': `${canonical}#webpage` },
        isPartOf: { '@id': `${siteDetails.siteUrl}/#website` },
      }
    : null;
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
        name: t('meta_title'),
        item: canonical,
      },
    ],
  };
  const faqSchema = {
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
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema) }}
      />
      {serviceSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
        />
      )}
      {articleSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <Header
        locale={locale}
        languageSwitcherTargets={{
          en: getSeoPagePath('en', page),
          hr: getSeoPagePath('hr', page),
        }}
      />
      <main className="min-h-screen bg-background pt-28">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border bg-hero-gradient py-16 md:py-24">
          <div className="absolute inset-0 opacity-[0.04]" aria-hidden="true">
            <div className="absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-primary blur-3xl" />
          </div>
          <Container>
            <nav
              className="relative mx-auto mb-10 flex max-w-4xl items-center justify-center gap-2 text-sm text-muted-foreground"
              aria-label={commonT('breadcrumb_label')}
            >
              <Link href="/" className="hover:text-primary">
                {commonT('breadcrumb_home')}
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-foreground">{t('eyebrow')}</span>
            </nav>
            <div className="relative mx-auto max-w-4xl text-center">
              <span className="inline-flex rounded-full border border-primary/20 bg-primary/10 px-4 py-1 text-sm font-normal text-primary">
                {t('eyebrow')}
              </span>
              <h1 className="mt-6 text-[40px] font-[family-name:var(--font-display)] tracking-tight text-foreground md:text-[48px]">
                {t('h1')}
              </h1>
              <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-muted-foreground md:text-xl">
                {t('lead')}
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  href="/features"
                  className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 font-normal text-primary-foreground transition-colors hover:bg-primary-hover"
                >
                  {commonT('primary_cta')}
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center rounded-full border border-border bg-card px-6 py-3 font-normal text-foreground transition-colors hover:bg-secondary"
                >
                  {commonT('secondary_cta')}
                </Link>
              </div>
            </div>
          </Container>
        </section>

        {/* Bullets */}
        <section className="py-14">
          <Container>
            <ul className="grid gap-4 md:grid-cols-3">
              {bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="rounded-lg border border-border bg-card p-6 text-base font-light leading-7 text-foreground shadow-subtle"
                >
                  {bullet}
                </li>
              ))}
            </ul>
          </Container>
        </section>

        {/* How It Works */}
        {howItWorks.length > 0 && (
          <section className="py-14 border-t border-border">
            <Container>
              <h2 className="text-[32px] font-light tracking-tight text-foreground text-center">
                {commonT('how_it_works_title')}
              </h2>
              <div className="mt-10 grid gap-8 md:grid-cols-4">
                {howItWorks.map((item) => (
                  <div key={item.step} className="text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary text-xl font-normal text-primary-foreground">
                      {item.step}
                    </div>
                    <h3 className="mt-4 text-lg font-light text-foreground">{item.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </Container>
          </section>
        )}

        {/* Sections */}
        <section className="py-16">
          <Container>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sections.map((section) => (
                <article key={section.heading} className="rounded-lg bg-secondary p-6">
                  <h2 className="text-[22px] font-light tracking-tight text-foreground">
                    {section.heading}
                  </h2>
                  <p className="mt-4 leading-7 text-muted-foreground">{section.body}</p>
                </article>
              ))}
            </div>
          </Container>
        </section>

        {/* Use Cases */}
        {useCases.length > 0 && (
          <section className="py-14 border-t border-border">
            <Container>
              <h2 className="text-[32px] font-light tracking-tight text-foreground text-center">
                {commonT('use_cases_title')}
              </h2>
              <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {useCases.map((useCase) => (
                  <div
                    key={useCase}
                    className="rounded-lg border border-border bg-card p-5 text-sm font-light leading-6 text-foreground"
                  >
                    {useCase}
                  </div>
                ))}
              </div>
            </Container>
          </section>
        )}

        {/* Detailed Sections */}
        {detailedSections.length > 0 && (
          <section className="py-14 border-t border-border">
            <Container>
              <div className="mx-auto max-w-3xl space-y-12">
                {detailedSections.map((section) => (
                  <article key={section.heading}>
                    <h2 className="text-[22px] font-light tracking-tight text-foreground">
                      {section.heading}
                    </h2>
                    <p className="mt-4 leading-8 text-muted-foreground">{section.body}</p>
                  </article>
                ))}
              </div>
            </Container>
          </section>
        )}

        {/* Related Pages */}
        <section className="border-t border-border py-14">
          <Container>
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="text-[32px] font-light tracking-tight text-foreground">
                {commonT('related_pages_title')}
              </h2>
              <p className="mt-4 text-lg leading-8 text-muted-foreground">
                {commonT('related_pages_body')}
              </p>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-2">
              {relatedPages.map((relatedPage) => (
                <Link
                  key={relatedPage.id}
                  href={relatedPage.path}
                  className="group rounded-lg border border-border bg-card p-6 shadow-subtle transition-colors hover:border-primary/40 hover:bg-secondary"
                >
                  <h3 className="text-xl font-light text-foreground">{relatedPage.title}</h3>
                  <p className="mt-3 line-clamp-3 leading-7 text-muted-foreground">
                    {relatedPage.description}
                  </p>
                  <span className="mt-5 inline-flex font-normal text-primary group-hover:text-primary-hover">
                    {commonT('related_page_cta')}
                  </span>
                </Link>
              ))}
            </div>
          </Container>
        </section>

        {/* Preview / Proof */}
        <section className="border-y border-border bg-card py-16">
          <Container>
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
              <div>
                <h2 className="text-[32px] font-light tracking-tight text-foreground">
                  {commonT('preview_title')}
                </h2>
                <p className="mt-4 text-lg leading-8 text-muted-foreground">
                  {commonT('preview_body')}
                </p>
                <div className="mt-8 rounded-lg border border-border bg-background p-6">
                  <h3 className="text-xl font-light text-foreground">{commonT('trust_title')}</h3>
                  <p className="mt-3 leading-7 text-muted-foreground">{commonT('trust_body')}</p>
                  <ul className="mt-5 space-y-3">
                    {trustItems.map((item) => (
                      <li key={item} className="flex gap-3 text-sm leading-6 text-foreground">
                        <span
                          className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {proofCards.map((card) => (
                  <article
                    key={card.title}
                    className="overflow-hidden rounded-lg border border-border bg-background shadow-subtle"
                  >
                    <div className="relative mx-auto mt-6 h-72 w-36 overflow-hidden rounded-lg border border-border bg-secondary">
                      <Image
                        src={card.image}
                        alt={card.alt}
                        fill
                        sizes="144px"
                        className="object-cover object-top"
                      />
                    </div>
                    <div className="p-6">
                      <h3 className="text-lg font-light text-foreground">{card.title}</h3>
                      <p className="mt-3 text-sm leading-6 text-muted-foreground">{card.body}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </Container>
        </section>

        {/* FAQ */}
        <section className="py-20">
          <Container>
            <div className="mx-auto max-w-3xl">
              <h2 className="text-[32px] font-light tracking-tight text-foreground">
                {commonT('faq_title')}
              </h2>
              <div className="mt-8 space-y-5">
                {faqs.map((item) => (
                  <article key={item.question} className="rounded-lg border border-border p-6">
                    <h3 className="font-light text-foreground">{item.question}</h3>
                    <p className="mt-3 leading-7 text-muted-foreground">{item.answer}</p>
                  </article>
                ))}
              </div>
            </div>
          </Container>
        </section>

        <CTA locale={locale} />
      </main>
      <Footer locale={locale} />
    </>
  );
}
