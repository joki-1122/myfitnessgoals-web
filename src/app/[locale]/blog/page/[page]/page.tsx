import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing, Locale } from '@/i18n/routing';
import { siteDetails } from '@/data/landing/siteDetails';
import { getBlogPosts, getBlogTotalPages, BLOG_POSTS_PER_PAGE } from '@/data/blog/posts';
import { BlogIndexContent } from '../../_components/blog-index-content';
import { buildHreflangLanguages } from '@/lib/hreflang';
import { localePrefix, ogLocale } from '@/lib/locale-path';

type Props = {
  params: Promise<{ locale: Locale; page: string }>;
};

export const dynamic = 'force-static';

function getPageUrl(locale: Locale, page: number) {
  return page === 1
    ? `${siteDetails.siteUrl}${localePrefix(locale)}/blog`
    : `${siteDetails.siteUrl}${localePrefix(locale)}/blog/page/${page}`;
}

export function generateStaticParams() {
  const totalPages = getBlogTotalPages(BLOG_POSTS_PER_PAGE);

  return routing.locales.flatMap((locale) =>
    Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) => ({
      locale,
      page: String(index + 2),
    })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, page } = await params;
  const currentPage = Number(page);
  const totalPages = getBlogTotalPages(BLOG_POSTS_PER_PAGE);

  if (!Number.isInteger(currentPage) || currentPage < 2 || currentPage > totalPages) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: 'Metadata.pages.blog' });
  const title = t('paginated_title', { page: currentPage });
  const description = t('paginated_description', { page: currentPage });
  const pageUrl = getPageUrl(locale, currentPage);

  return {
    title,
    description,
    alternates: {
      canonical: pageUrl,
      languages: buildHreflangLanguages((lang) => getPageUrl(lang, currentPage)),
    },
    openGraph: {
      locale: ogLocale(locale),
      siteName: siteDetails.siteName,
      title,
      description,
      url: pageUrl,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function PaginatedBlogIndexPage({ params }: Props) {
  const { locale, page } = await params;
  setRequestLocale(locale);

  const currentPage = Number(page);
  const totalPages = getBlogTotalPages(BLOG_POSTS_PER_PAGE);

  if (!Number.isInteger(currentPage) || currentPage < 2 || currentPage > totalPages) {
    notFound();
  }

  const indexT = await getTranslations({ locale, namespace: 'Blog.index' });
  const posts = getBlogPosts(locale).slice(
    (currentPage - 1) * BLOG_POSTS_PER_PAGE,
    currentPage * BLOG_POSTS_PER_PAGE,
  );

  const pageUrl = getPageUrl(locale, currentPage);
  const prevUrl = currentPage > 1 ? getPageUrl(locale, currentPage - 1) : null;
  const nextUrl = currentPage < totalPages ? getPageUrl(locale, currentPage + 1) : null;

  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${pageUrl}#blog`,
    name: indexT('schema_name'),
    description: indexT('schema_description_paginated'),
    url: pageUrl,
    inLanguage: locale,
    isPartOf: { '@id': `${siteDetails.siteUrl}/#website` },
    publisher: { '@id': `${siteDetails.siteUrl}/#organization` },
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: indexT('breadcrumb_home'),
        item: `${siteDetails.siteUrl}${localePrefix(locale)}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: indexT('breadcrumb_blog'),
        item: `${siteDetails.siteUrl}${localePrefix(locale)}/blog`,
      },
    ],
  };
  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${pageUrl}#itemlist`,
    itemListOrder: 'https://schema.org/ItemListOrderDescending',
    numberOfItems: posts.length,
    itemListElement: posts.map((post, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${siteDetails.siteUrl}${localePrefix(locale)}/blog/${post.slug}`,
      name: post.content.title,
    })),
  };

  return (
    <>
      {/* rel=prev/next are hoisted to <head> by Next when rendered from a server component */}
      {prevUrl ? <link rel="prev" href={prevUrl} /> : null}
      {nextUrl ? <link rel="next" href={nextUrl} /> : null}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />
      <BlogIndexContent
        locale={locale}
        currentPage={currentPage}
        totalPages={totalPages}
        posts={posts}
      />
    </>
  );
}
