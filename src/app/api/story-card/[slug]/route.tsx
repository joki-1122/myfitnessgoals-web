import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import type { PublicTrainerProfile } from '@/models/portfolio';

export const runtime = 'edge';

const API_URL = process.env['API_URL_INTERNAL'] ?? process.env['NEXT_PUBLIC_API_URL'] ?? '';
const SITE_URL = 'https://www.myfitnessgoals.app';

async function loadGoogleFont(query: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${query.replace(/ /g, '+')}&display=swap`,
      { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' } },
    ).then((r) => r.text());
    const match = /url\((.+?)\)/.exec(css);
    if (!match) return null;
    return fetch(match[1]).then((r) => r.arrayBuffer());
  } catch {
    return null;
  }
}

async function toDataUri(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const mime = res.headers.get('content-type') ?? 'image/jpeg';
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    return `data:${mime};base64,${btoa(binary)}`;
  } catch {
    return null;
  }
}

function formatPrice(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(cents / 100);
  } catch {
    return `${cents / 100} ${currency}`;
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = req.nextUrl.searchParams.get('locale') ?? 'en';
  const isHr = locale === 'hr';

  const profile = await fetch(`${API_URL}/api/v1/trainers/by-slug/${slug}/portfolio`, {
    headers: { 'Accept-Language': locale },
  })
    .then((r) => (r.ok ? (r.json() as Promise<PublicTrainerProfile>) : null))
    .catch(() => null);

  if (!profile) return new Response('Not found', { status: 404 });

  const [avatarDataUri, coverDataUri, logoDataUri, serifData, sansData, sansBoldData] =
    await Promise.all([
      profile.profile_image_url ? toDataUri(profile.profile_image_url) : Promise.resolve(null),
      profile.cover_image_url ? toDataUri(profile.cover_image_url) : Promise.resolve(null),
      toDataUri(`${SITE_URL}/images/mfg-logo-mark.png`),
      loadGoogleFont('DM Serif Display'),
      loadGoogleFont('DM Sans'),
      loadGoogleFont('DM Sans:wght@700'),
    ]);

  const fonts: { name: string; data: ArrayBuffer; style: 'normal'; weight: 400 | 700 }[] = [];
  if (sansData) fonts.push({ name: 'DM Sans', data: sansData, style: 'normal', weight: 400 });
  if (sansBoldData)
    fonts.push({ name: 'DM Sans', data: sansBoldData, style: 'normal', weight: 700 });
  if (serifData)
    fonts.push({ name: 'DM Serif Display', data: serifData, style: 'normal', weight: 400 });
  const serif = serifData ? 'DM Serif Display' : 'Georgia, serif';
  const sans = sansData ? 'DM Sans' : 'system-ui, sans-serif';

  const initials =
    profile.trainer_name
      ?.split(' ')
      .map((n: string) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) ?? '?';

  const tags = profile.tags?.slice(0, 4) ?? [];
  const price =
    profile.price_per_session > 0
      ? formatPrice(profile.price_per_session, profile.price_currency)
      : null;
  const hasStats = profile.years_of_experience > 0;

  // ─── Localized in-image copy ──────────────────────────────────────────
  const yrsLabel = isHr ? 'god. iskustva' : 'yrs experience';
  const sessionLabel = isHr ? '/ termin' : '/ session';
  const ctaLabel = isHr ? 'Rezerviraj termin' : 'Book a session';
  const badgeLabel = profile.is_featured
    ? isHr
      ? 'Istaknuto'
      : 'Featured'
    : profile.is_verified
      ? isHr
        ? 'Provjereno'
        : 'Verified'
      : null;

  // ─── Design tokens ────────────────────────────────────────────────────
  const BG = '#05080f';
  const TEAL = '#16b8b0';
  const BLUE = '#0e5d8f';
  const WHITE = '#ffffff';
  const W90 = 'rgba(255,255,255,0.90)';
  const W55 = 'rgba(255,255,255,0.55)';
  const W14 = 'rgba(255,255,255,0.14)';
  const PAD = 72;
  const COVER_H = 780;
  const headline =
    profile.headline && profile.headline.length > 72
      ? `${profile.headline.slice(0, 72)}…`
      : profile.headline;

  return new ImageResponse(
    <div
      style={{
        width: 1080,
        height: 1920,
        display: 'flex',
        flexDirection: 'column',
        background: BG,
        fontFamily: sans,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* ══ COVER HERO ════════════════════════════════════════════════ */}
      <div style={{ display: 'flex', position: 'relative', width: 1080, height: COVER_H }}>
        {coverDataUri ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverDataUri}
            width={1080}
            height={COVER_H}
            alt=""
            style={{ objectFit: 'cover', width: 1080, height: COVER_H }}
          />
        ) : (
          <div
            style={{
              display: 'flex',
              width: 1080,
              height: COVER_H,
              background: `radial-gradient(circle at 28% 18%, ${BLUE}66 0%, transparent 55%), radial-gradient(circle at 82% 55%, ${TEAL}40 0%, transparent 52%), linear-gradient(160deg, #0a1626 0%, ${BG} 70%)`,
            }}
          />
        )}

        {/* Uniform tint — unifies any cover photo into the brand look + lifts contrast */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: 1080,
            height: COVER_H,
            display: 'flex',
            background: 'rgba(5,8,15,0.34)',
          }}
        />
        {/* Bottom scrim — fades the cover into the dark canvas */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: 1080,
            height: COVER_H,
            display: 'flex',
            background: `linear-gradient(180deg, rgba(5,8,15,0) 30%, rgba(5,8,15,0.55) 68%, ${BG} 100%)`,
          }}
        />
        {/* Top scrim — keeps the brand lockup legible over any photo */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: 1080,
            height: 260,
            display: 'flex',
            background: 'linear-gradient(180deg, rgba(5,8,15,0.72) 0%, transparent 100%)',
          }}
        />

        {/* Brand lockup — top-left */}
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: PAD,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 20,
          }}
        >
          <div
            style={{
              width: 116,
              height: 116,
              borderRadius: '50%',
              background: WHITE,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 40px rgba(255,255,255,0.40), 0 10px 30px rgba(0,0,0,0.55)',
              flexShrink: 0,
            }}
          >
            {logoDataUri && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoDataUri} width={104} height={104} alt="" />
            )}
          </div>
          <span
            style={{
              color: WHITE,
              fontSize: 58,
              fontFamily: serif,
              lineHeight: 1,
              textShadow: '0 2px 16px rgba(0,0,0,0.8), 0 0 2px rgba(0,0,0,0.5)',
            }}
          >
            MyFitnessGoals
          </span>
        </div>

        {/* Trust badge — top-right */}
        {badgeLabel && (
          <div
            style={{
              position: 'absolute',
              top: 64,
              right: PAD,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              padding: '12px 26px',
              borderRadius: 100,
              background: 'rgba(5,8,15,0.55)',
              border: `1.5px solid ${TEAL}`,
            }}
          >
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: TEAL,
                display: 'flex',
              }}
            />
            <span
              style={{
                color: WHITE,
                fontSize: 26,
                fontWeight: 700,
                letterSpacing: 1,
                textTransform: 'uppercase',
              }}
            >
              {badgeLabel}
            </span>
          </div>
        )}
      </div>

      {/* ══ CONTENT — overlaps the cover via negative margin ══════════ */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          padding: `0 ${PAD}px`,
          marginTop: -168,
        }}
      >
        {/* Avatar */}
        <div
          style={{
            width: 280,
            height: 280,
            borderRadius: '50%',
            overflow: 'hidden',
            border: `5px solid ${TEAL}`,
            boxShadow: `0 0 0 10px rgba(14,93,143,0.25), 0 32px 70px rgba(0,0,0,0.6)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #0f2040 0%, #0a1628 100%)',
            flexShrink: 0,
          }}
        >
          {avatarDataUri ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarDataUri}
              width={280}
              height={280}
              alt=""
              style={{ objectFit: 'cover', width: '100%', height: '100%' }}
            />
          ) : (
            <span style={{ fontSize: 110, color: TEAL, fontFamily: serif }}>{initials}</span>
          )}
        </div>

        {/* Name */}
        <div
          style={{
            fontSize: 92,
            fontFamily: serif,
            color: WHITE,
            lineHeight: 1.0,
            letterSpacing: -2,
            marginTop: 32,
          }}
        >
          {profile.trainer_name}
        </div>

        {/* Headline — styled as a pull-quote / tagline */}
        {headline && (
          <div
            style={{
              display: 'flex',
              marginTop: 22,
              paddingLeft: 28,
              borderLeft: `6px solid ${TEAL}`,
            }}
          >
            <span style={{ fontSize: 44, fontFamily: serif, color: W90, lineHeight: 1.3 }}>
              {headline}
            </span>
          </div>
        )}

        {/* Location */}
        {profile.location_city && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              color: W55,
              fontSize: 30,
              marginTop: 18,
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: TEAL,
                display: 'flex',
              }}
            />
            {profile.location_city}
            {profile.location_country && `, ${profile.location_country}`}
          </div>
        )}

        {/* Stats */}
        {hasStats && (
          <div style={{ display: 'flex', gap: 64, marginTop: 44 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 70, color: WHITE, fontFamily: serif, lineHeight: 1 }}>
                {profile.years_of_experience}
              </span>
              <span
                style={{
                  fontSize: 24,
                  color: TEAL,
                  letterSpacing: 2,
                  textTransform: 'uppercase',
                }}
              >
                {yrsLabel}
              </span>
            </div>
          </div>
        )}

        {/* Tags */}
        {tags.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 40 }}>
            {tags.map((tag) => (
              <div
                key={tag.id}
                style={{
                  display: 'flex',
                  padding: '13px 28px',
                  borderRadius: 100,
                  border: `1px solid ${W14}`,
                  color: W90,
                  fontSize: 28,
                  background: 'rgba(255,255,255,0.05)',
                }}
              >
                {tag.name}
              </div>
            ))}
          </div>
        )}

        {/* Price */}
        {price && (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginTop: 44 }}>
            <span style={{ fontSize: 84, color: WHITE, fontFamily: serif, lineHeight: 1 }}>
              {price}
            </span>
            <span style={{ fontSize: 34, color: W55 }}>{sessionLabel}</span>
          </div>
        )}
      </div>

      {/* Spacer pushes the slim footer to the bottom */}
      <div style={{ flex: 1, display: 'flex', minHeight: 40 }} />

      {/* ══ SLIM FOOTER — destination + CTA, no heavy bar ════════════ */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          padding: `0 ${PAD}px 64px`,
        }}
      >
        {/* Teal accent rule */}
        <div
          style={{
            height: 4,
            width: 120,
            borderRadius: 4,
            background: `linear-gradient(90deg, ${TEAL} 0%, ${BLUE} 100%)`,
            display: 'flex',
            marginBottom: 28,
          }}
        />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ color: WHITE, fontSize: 40, fontFamily: serif, lineHeight: 1 }}>
            myfitnessgoals.app
          </span>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '16px 34px',
              borderRadius: 100,
              background: `linear-gradient(90deg, ${TEAL} 0%, ${BLUE} 100%)`,
              color: WHITE,
              fontSize: 30,
              fontWeight: 700,
            }}
          >
            {ctaLabel} →
          </div>
        </div>
      </div>
    </div>,
    { width: 1080, height: 1920, fonts },
  );
}
