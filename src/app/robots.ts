import { MetadataRoute } from 'next';
import { siteDetails } from '@/data/landing/siteDetails';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = siteDetails.siteUrl;

  return {
    rules: [
      {
        userAgent: '*',
        disallow: [
          '/api/',
          '/admin/',
          '/affiliate/',
          '/client/',
          '/home/',
          '/exercise/',
          '/contract/',
          '/routines/',
          '/trainer/',
          '/settings/',
          '/portfolio/',
          '/workouts/',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
