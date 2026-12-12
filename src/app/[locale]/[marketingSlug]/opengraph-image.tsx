import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { getSeoPageBySlug } from '@/data/seo-pages';
import { siteDetails } from '@/data/landing/siteDetails';
import type { Locale } from '@/i18n/routing';

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

type Props = {
  params: Promise<{ locale: Locale; marketingSlug: string }>;
};

export default async function Image({ params }: Props) {
  const { locale, marketingSlug } = await params;
  const page = getSeoPageBySlug(locale, marketingSlug);

  if (!page) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: `Marketing.pages.${page.id}` });

  return new ImageResponse(
    <div
      style={{
        alignItems: 'center',
        background: 'linear-gradient(135deg, #08111f 0%, #123c69 48%, #14b8a6 100%)',
        color: 'white',
        display: 'flex',
        height: '100%',
        justifyContent: 'space-between',
        padding: '70px',
        width: '100%',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, width: 660 }}>
        <div
          style={{
            background: 'rgba(255,255,255,0.14)',
            border: '1px solid rgba(255,255,255,0.24)',
            borderRadius: 999,
            color: '#ccfbf1',
            fontSize: 24,
            fontWeight: 800,
            padding: '12px 22px',
            width: 'fit-content',
          }}
        >
          {t('eyebrow')}
        </div>
        <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1.02 }}>{t('h1')}</div>
        <div style={{ color: '#dbeafe', fontSize: 27, lineHeight: 1.32 }}>{t('lead')}</div>
        <div style={{ alignItems: 'center', display: 'flex', gap: 14, paddingTop: 8 }}>
          <img alt="" height="54" src={`${siteDetails.siteUrl}${siteDetails.logoUrl}`} width="54" />
          <div style={{ fontSize: 26, fontWeight: 800 }}>{siteDetails.siteName}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 18 }}>
        <img
          alt=""
          src={`${siteDetails.siteUrl}/images/mobile-app-dashboard.png`}
          style={{
            border: '10px solid rgba(255,255,255,0.18)',
            borderRadius: 38,
            boxShadow: '0 35px 80px rgba(0,0,0,0.35)',
            height: 470,
            objectFit: 'cover',
            width: 238,
          }}
        />
        <img
          alt=""
          src={`${siteDetails.siteUrl}/images/mobile-app-analytics.png`}
          style={{
            border: '10px solid rgba(255,255,255,0.18)',
            borderRadius: 38,
            boxShadow: '0 35px 80px rgba(0,0,0,0.35)',
            height: 430,
            marginTop: 40,
            objectFit: 'cover',
            width: 218,
          }}
        />
      </div>
    </div>,
    size,
  );
}
