import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import { siteDetails } from '@/data/landing/siteDetails';
import type { Locale } from '@/i18n/routing';

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

type Props = {
  params: Promise<{ locale: Locale }>;
};

export default async function Image({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Tools.index' });

  return new ImageResponse(
    <div
      style={{
        background: 'linear-gradient(135deg, #0b1220 0%, #14532d 52%, #bef264 100%)',
        color: 'white',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        justifyContent: 'space-between',
        padding: '74px',
        width: '100%',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ alignItems: 'center', display: 'flex', gap: 18 }}>
          <img alt="" height="70" src={`${siteDetails.siteUrl}${siteDetails.logoUrl}`} width="70" />
          <div style={{ fontSize: 32, fontWeight: 800 }}>{siteDetails.siteName}</div>
        </div>
        <div
          style={{
            background: 'rgba(255,255,255,0.16)',
            borderRadius: 999,
            color: '#ecfccb',
            fontSize: 24,
            fontWeight: 800,
            padding: '12px 22px',
          }}
        >
          {t('eyebrow')}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22, width: 850 }}>
        <div style={{ fontSize: 72, fontWeight: 900, lineHeight: 1 }}>{t('h1')}</div>
        <div style={{ color: '#e0f2fe', fontSize: 30, lineHeight: 1.32 }}>{t('lead')}</div>
      </div>
      <div style={{ display: 'flex', gap: 22 }}>
        {['TDEE', 'Protein', '1RM'].map((label) => (
          <div
            key={label}
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: '1px solid rgba(255,255,255,0.24)',
              borderRadius: 26,
              fontSize: 30,
              fontWeight: 900,
              padding: '22px 30px',
            }}
          >
            {label}
          </div>
        ))}
      </div>
    </div>,
    size,
  );
}
