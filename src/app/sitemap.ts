import { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { BLOG_POSTS_PER_PAGE, blogPosts, getBlogTotalPages } from '@/data/blog/posts';
import { siteDetails } from '@/data/landing/siteDetails';
import { getSeoPagePath, seoPages } from '@/data/seo-pages';
import { getSeoToolPath, getSeoToolsIndexPath, seoTools } from '@/data/tools';
import { buildHreflangLanguages } from '@/lib/hreflang';
import { localePrefix } from '@/lib/locale-path';

function getPublicPagePath(locale: (typeof routing.locales)[number], page: string) {
  if (page === '/tools') {
    return getSeoToolsIndexPath(locale);
  }

  // page === '' is the home — for HR (default locale) this returns '', which
  // joinUrl below normalises so the URL stays `${siteUrl}` without a trailing
  // slash. Sub-pages get the locale prefix + page segment: '/contact' for HR,
  // '/en/contact' for EN.
  return `${localePrefix(locale)}${page}`;
}

// Stable lastmod for pages without per-content timestamps. Bump this when site
// content meaningfully changes — using `new Date()` on every build erodes the
// trust signal that lastmod is supposed to provide.
const SITE_CONTENT_UPDATED_AT = new Date('2026-05-21');

function priorityForPublicPage(page: string): number {
  if (page === '') return 1.0;
  if (page === '/features') return 0.9;
  if (page.startsWith('/legal/')) return 0.3;
  return 0.8;
}

function changeFrequencyForPublicPage(
  page: string,
): MetadataRoute.Sitemap[number]['changeFrequency'] {
  if (page === '') return 'weekly';
  if (page === '/tools') return 'monthly';
  if (page.startsWith('/legal/')) return 'yearly';
  return 'weekly';
}

function joinUrl(base: string, path: string) {
  // HR home returns '' from localePrefix, so the URL collapses to bare
  // `${base}` instead of `${base}/` — matches the "no trailing slash on host
  // root" canonical convention used elsewhere in the codebase.
  return path === '' ? base : `${base}${path}`;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = siteDetails.siteUrl;

  // Public pages that should be indexed
  const publicPages = [
    '',
    '/features',
    '/faq',
    '/contact',
    '/blog',
    '/tools',
    '/legal/privacy',
    '/legal/terms',
  ];

  // Generate sitemap entries for each locale and page
  const sitemapEntries: MetadataRoute.Sitemap = [];

  routing.locales.forEach((locale) => {
    publicPages.forEach((page) => {
      const pagePath = getPublicPagePath(locale, page);
      sitemapEntries.push({
        url: joinUrl(baseUrl, pagePath),
        lastModified: SITE_CONTENT_UPDATED_AT,
        changeFrequency: changeFrequencyForPublicPage(page),
        priority: priorityForPublicPage(page),
        alternates: {
          languages: buildHreflangLanguages((lang) =>
            joinUrl(baseUrl, getPublicPagePath(lang, page)),
          ),
        },
      });
    });
  });

  const totalBlogPages = getBlogTotalPages(BLOG_POSTS_PER_PAGE);
  for (let page = 2; page <= totalBlogPages; page += 1) {
    routing.locales.forEach((locale) => {
      const path = `/blog/page/${page}`;
      sitemapEntries.push({
        url: `${baseUrl}${localePrefix(locale)}${path}`,
        lastModified: SITE_CONTENT_UPDATED_AT,
        changeFrequency: 'weekly',
        priority: 0.6,
        alternates: {
          languages: buildHreflangLanguages((lang) => `${baseUrl}${localePrefix(lang)}${path}`),
        },
      });
    });
  }

  seoPages.forEach((page) => {
    routing.locales.forEach((locale) => {
      sitemapEntries.push({
        url: `${baseUrl}${getSeoPagePath(locale, page)}`,
        lastModified: SITE_CONTENT_UPDATED_AT,
        changeFrequency: 'weekly',
        priority: 0.85,
        alternates: {
          languages: buildHreflangLanguages((lang) => `${baseUrl}${getSeoPagePath(lang, page)}`),
        },
      });
    });
  });

  seoTools.forEach((tool) => {
    routing.locales.forEach((locale) => {
      sitemapEntries.push({
        url: `${baseUrl}${getSeoToolPath(locale, tool)}`,
        lastModified: SITE_CONTENT_UPDATED_AT,
        changeFrequency: 'monthly',
        priority: 0.8,
        alternates: {
          languages: buildHreflangLanguages((lang) => `${baseUrl}${getSeoToolPath(lang, tool)}`),
        },
      });
    });
  });

  blogPosts.forEach((post) => {
    routing.locales.forEach((locale) => {
      sitemapEntries.push({
        url: `${baseUrl}${localePrefix(locale)}/blog/${post.slug[locale]}`,
        lastModified: new Date(post.content[locale].updatedAt),
        changeFrequency: 'monthly',
        priority: 0.75,
        alternates: {
          languages: buildHreflangLanguages(
            (lang) => `${baseUrl}${localePrefix(lang)}/blog/${post.slug[lang]}`,
          ),
        },
      });
    });
  });

  return sitemapEntries;
}
