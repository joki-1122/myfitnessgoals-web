import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Container } from '@/components/landing/Container';
import { Link } from '@/i18n/routing';
import { Locale, routing } from '@/i18n/routing';
import { siteDetails } from '@/data/landing/siteDetails';
import { blogPosts, getBlogPostBySlug, getBlogPostPath, getBlogPosts } from '@/data/blog/posts';
import { getRelatedSeoPagesForBlogPost, getSeoPagePath } from '@/data/seo-pages';
import { buildHreflangLanguages } from '@/lib/hreflang';
import { localePrefix, ogLocale } from '@/lib/locale-path';

type Props = {
  params: Promise<{ locale: Locale; slug: string }>;
};

export const dynamic = 'force-static';

export function generateStaticParams() {
  return blogPosts.flatMap((post) =>
    routing.locales.map((locale) => ({
      locale,
      slug: post.slug[locale],
    })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = getBlogPostBySlug(locale, slug);

  if (!post) {
    return {};
  }

  const blogT = await getTranslations({ locale, namespace: 'Blog.article' });
  const content = post.content[locale];
  const canonical = `${siteDetails.siteUrl}${getBlogPostPath(locale, post)}`;
  const previewImage = `${siteDetails.siteUrl}/images/mobile-app-dashboard.png`;
  const authorName = blogT('author_name');

  return {
    title: content.title,
    description: content.description,
    keywords: content.keywords,
    authors: [{ name: authorName, url: siteDetails.siteUrl }],
    alternates: {
      canonical,
      languages: buildHreflangLanguages(
        (lang) => `${siteDetails.siteUrl}${getBlogPostPath(lang, post)}`,
      ),
    },
    openGraph: {
      locale: ogLocale(locale),
      siteName: siteDetails.siteName,
      title: content.title,
      description: content.description,
      url: canonical,
      type: 'article',
      publishedTime: content.publishedAt,
      modifiedTime: content.updatedAt,
      authors: [authorName],
      section: content.category,
      tags: content.keywords,
      images: [
        {
          url: previewImage,
          width: 1200,
          height: 630,
          alt: content.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: content.title,
      description: content.description,
      images: [previewImage],
    },
  };
}

export default async function BlogArticlePage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const post = getBlogPostBySlug(locale, slug);

  if (!post) {
    notFound();
  }

  const blogT = await getTranslations({ locale, namespace: 'Blog.article' });
  const content = post.content[locale];
  const isHr = locale === 'hr';
  const alternateLocale = locale === 'hr' ? 'en' : 'hr';
  const relatedPosts = getBlogPosts(locale)
    .filter((entry) => entry.id !== post.id)
    .slice(0, 2);
  const relatedSeoPages = await Promise.all(
    getRelatedSeoPagesForBlogPost(post.id).map(async (seoPage) => {
      const seoT = await getTranslations({
        locale,
        namespace: `Marketing.pages.${seoPage.id}`,
      });
      return {
        id: seoPage.id,
        path: getSeoPagePath(locale, seoPage).replace(`/${locale}`, ''),
        title: seoT('h1'),
        eyebrow: seoT('eyebrow'),
      };
    }),
  );
  const secondaryCtaHref = post.id === 'creatine-guide' ? '/blog' : '/contact';

  const canonical = `${siteDetails.siteUrl}${getBlogPostPath(locale, post)}`;
  const previewImage = `${siteDetails.siteUrl}/images/mobile-app-dashboard.png`;
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${canonical}#article`,
    headline: content.title,
    ...(content.alternateNames && content.alternateNames.length > 0
      ? { alternateName: content.alternateNames }
      : {}),
    description: content.description,
    datePublished: content.publishedAt,
    dateModified: content.updatedAt,
    author: {
      '@type': 'Organization',
      '@id': `${siteDetails.siteUrl}/#organization`,
      name: blogT('author_name'),
      url: siteDetails.siteUrl,
    },
    reviewedBy: { '@id': `${siteDetails.siteUrl}/#organization` },
    publisher: { '@id': `${siteDetails.siteUrl}/#organization` },
    image: [previewImage],
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    isPartOf: { '@id': `${siteDetails.siteUrl}${localePrefix(locale)}/blog#blog` },
    inLanguage: locale,
    articleSection: content.category,
    keywords: content.keywords.join(', '),
  };
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${canonical}#faq`,
    mainEntity: content.faq.map((item) => ({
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
    '@id': `${canonical}#breadcrumb`,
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
        name: 'Blog',
        item: `${siteDetails.siteUrl}${localePrefix(locale)}/blog`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: content.title,
        item: canonical,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      {content.faq.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Header
        locale={locale}
        languageSwitcherTargets={{
          en: getBlogPostPath('en', post),
          hr: getBlogPostPath('hr', post),
        }}
      />
      <main className="min-h-screen bg-background pt-28 pb-20">
        <Container className="max-w-5xl">
          <nav className="mb-8 text-sm text-muted-foreground" aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="hover:text-primary">
                  {isHr ? 'Početna' : 'Home'}
                </Link>
              </li>
              <li>/</li>
              <li>
                <Link href="/blog" className="hover:text-primary">
                  Blog
                </Link>
              </li>
              <li>/</li>
              <li className="text-foreground">{content.category}</li>
            </ol>
          </nav>

          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
            <article className="rounded-lg border border-border bg-card p-8 shadow-subtle md:p-12">
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="rounded-full bg-primary/10 px-3 py-0.5 text-[11px] font-medium uppercase tracking-wider text-primary">
                  {content.category}
                </span>
                <span className="text-muted-foreground">{content.readTime}</span>
                <span className="text-muted-foreground">
                  {blogT('updated')} {content.updatedAt}
                </span>
              </div>

              <h1 className="mt-6 text-[40px] font-[family-name:var(--font-display)] tracking-tight text-foreground md:text-[48px]">
                {content.title}
              </h1>
              <p className="mt-6 text-lg leading-8 text-muted-foreground">{content.description}</p>
              <div className="mt-6 rounded-lg border border-border bg-secondary/60 p-4 text-sm leading-6 text-muted-foreground">
                <p>
                  {blogT('written_by')} <strong>{blogT('author_name')}</strong>
                </p>
                <p>{blogT('reviewed')}</p>
              </div>

              <div className="prose prose-slate mt-10 max-w-none dark:prose-invert">
                {content.intro.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}

                {content.sections.map((section) => (
                  <section key={section.heading}>
                    <h2>{section.heading}</h2>
                    {section.paragraphs.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                    {section.bullets ? (
                      <ul>
                        {section.bullets.map((bullet) => (
                          <li key={bullet}>{bullet}</li>
                        ))}
                      </ul>
                    ) : null}
                  </section>
                ))}

                <section>
                  <h2>{isHr ? 'Česta pitanja' : 'Frequently asked questions'}</h2>
                  {content.faq.map((item) => (
                    <div key={item.question}>
                      <h3>{item.question}</h3>
                      <p>{item.answer}</p>
                    </div>
                  ))}
                </section>
              </div>

              <section className="mt-12 rounded-lg bg-secondary p-7">
                <h2 className="text-2xl font-light text-foreground">{content.ctaTitle}</h2>
                <p className="mt-3 max-w-2xl text-muted-foreground">{content.ctaDescription}</p>
                <div className="mt-6 flex flex-wrap gap-4">
                  <Link
                    href="/features"
                    className="rounded-full bg-primary px-5 py-3 font-normal text-primary-foreground transition-colors hover:bg-primary-hover"
                  >
                    {content.ctaPrimary}
                  </Link>
                  <Link
                    href={secondaryCtaHref}
                    className="rounded-full border border-border px-5 py-3 font-normal text-foreground transition-colors hover:bg-background"
                  >
                    {content.ctaSecondary}
                  </Link>
                </div>
              </section>

              <section className="mt-8 rounded-lg border border-border p-6">
                <h2 className="text-xl font-light text-foreground">{blogT('health_note_title')}</h2>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {blogT('health_note')}
                </p>
              </section>
            </article>

            <aside className="space-y-6 lg:sticky lg:top-28">
              <div className="rounded-lg border border-border bg-card p-6 shadow-subtle">
                <h2 className="text-lg font-light text-foreground">
                  {isHr ? 'Druga jezična verzija' : 'Other language version'}
                </h2>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {isHr
                    ? 'Ovaj je članak dostupan i na engleskom jeziku.'
                    : 'This article is also available in Croatian.'}
                </p>
                <Link
                  href={`/blog/${post.slug[alternateLocale]}`}
                  locale={alternateLocale}
                  className="mt-4 inline-flex font-normal text-primary hover:text-primary-hover"
                >
                  {isHr ? 'Open English version' : 'Otvori hrvatsku verziju'}
                </Link>
              </div>

              {relatedSeoPages.length > 0 && (
                <div className="rounded-lg border border-border bg-card p-6 shadow-subtle">
                  <h2 className="text-lg font-light text-foreground">
                    {isHr ? 'Isprobaj MyFitnessGoals' : 'Try MyFitnessGoals'}
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {isHr
                      ? 'Praktične stranice za daljnji pregled platforme.'
                      : 'Practical pages to explore the platform.'}
                  </p>
                  <div className="mt-4 space-y-3">
                    {relatedSeoPages.map((seoPage) => (
                      <Link
                        key={seoPage.id}
                        href={seoPage.path}
                        className="block rounded-lg border border-border px-4 py-3 transition-colors hover:bg-secondary"
                      >
                        <p className="text-[11px] font-medium uppercase tracking-wider text-primary">
                          {seoPage.eyebrow}
                        </p>
                        <p className="mt-1.5 text-sm font-normal leading-5 text-foreground">
                          {seoPage.title}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-border bg-card p-6 shadow-subtle">
                <h2 className="text-lg font-light text-foreground">
                  {isHr ? 'Povezani članci' : 'Related articles'}
                </h2>
                <div className="mt-4 space-y-4">
                  {relatedPosts.map((entry) => (
                    <Link
                      key={entry.id}
                      href={`/blog/${entry.slug}`}
                      className="block rounded-lg border border-border px-4 py-4 transition-colors hover:bg-secondary"
                    >
                      <p className="text-sm font-medium text-primary">{entry.content.category}</p>
                      <p className="mt-2 font-normal leading-6 text-foreground">
                        {entry.content.title}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </Container>
      </main>
      <Footer locale={locale} />
    </>
  );
}
