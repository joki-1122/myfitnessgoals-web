import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import { siteDetails } from '@/data/landing/siteDetails';

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function Image({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Metadata' });

  return new ImageResponse(
    <div
      style={{
        alignItems: 'center',
        background: 'linear-gradient(135deg, #071a2d 0%, #0f513f 58%, #d9f99d 100%)',
        color: 'white',
        display: 'flex',
        height: '100%',
        justifyContent: 'space-between',
        padding: '70px',
        width: '100%',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 26, width: 610 }}>
        <div style={{ alignItems: 'center', display: 'flex', gap: 18 }}>
          <img alt="" height="72" src={`${siteDetails.siteUrl}${siteDetails.logoUrl}`} width="72" />
          <div style={{ fontSize: 34, fontWeight: 800 }}>{siteDetails.siteName}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 66, fontWeight: 900, lineHeight: 1.02 }}>{t('title')}</div>
          <div style={{ color: '#dbeafe', fontSize: 28, lineHeight: 1.35 }}>{t('description')}</div>
        </div>
      </div>
      <div
        style={{
          background: 'rgba(255,255,255,0.14)',
          border: '2px solid rgba(255,255,255,0.28)',
          borderRadius: 42,
          boxShadow: '0 40px 90px rgba(0,0,0,0.35)',
          display: 'flex',
          height: 500,
          overflow: 'hidden',
          padding: 12,
          width: 254,
        }}
      >
        <img
          alt=""
          src={`${siteDetails.siteUrl}/images/mobile-app-dashboard.png`}
          style={{ borderRadius: 30, height: '100%', objectFit: 'cover', width: '100%' }}
        />
      </div>
    </div>,
    size,
  );
}
