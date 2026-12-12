import { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { siteDetails } from '@/data/landing/siteDetails';
import { BLOG_POSTS_PER_PAGE, getBlogPosts, getBlogTotalPages } from '@/data/blog/posts';
import { BlogIndexContent } from './_components/blog-index-content';
import { buildHreflangLanguages } from '@/lib/hreflang';
import { localePrefix, ogLocale } from '@/lib/locale-path';

type Props = {
  params: Promise<{ locale: 'en' | 'hr' }>;
};

export const dynamic = 'force-static';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Metadata.pages.blog' });
  const title = t('title');
  const description = t('description');
  const pageUrl = `${siteDetails.siteUrl}${localePrefix(locale)}/blog`;

  return {
    title,
    description,
    alternates: {
      canonical: pageUrl,
      languages: buildHreflangLanguages(
        (lang) => `${siteDetails.siteUrl}${localePrefix(lang)}/blog`,
      ),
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

export default async function BlogIndexPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const indexT = await getTranslations({ locale, namespace: 'Blog.index' });
  const posts = getBlogPosts(locale).slice(0, BLOG_POSTS_PER_PAGE);
  const totalPages = getBlogTotalPages(BLOG_POSTS_PER_PAGE);

  const blogUrl = `${siteDetails.siteUrl}${localePrefix(locale)}/blog`;
  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${blogUrl}#blog`,
    name: indexT('schema_name'),
    description: indexT('schema_description'),
    url: blogUrl,
    inLanguage: locale,
    isPartOf: { '@id': `${siteDetails.siteUrl}/#website` },
    publisher: { '@id': `${siteDetails.siteUrl}/#organization` },
  };
  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${blogUrl}#webpage`,
    url: blogUrl,
    name: indexT('schema_name'),
    description: indexT('schema_description'),
    inLanguage: locale,
    isPartOf: { '@id': `${siteDetails.siteUrl}/#website` },
    primaryImageOfPage: `${siteDetails.siteUrl}/images/mobile-app-dashboard.png`,
    breadcrumb: { '@id': `${blogUrl}#breadcrumb` },
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${blogUrl}#breadcrumb`,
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
        item: blogUrl,
      },
    ],
  };
  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${blogUrl}#itemlist`,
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />
      <BlogIndexContent locale={locale} currentPage={1} totalPages={totalPages} posts={posts} />
    </>
  );
}
