import { cache } from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import Image from 'next/image';
import { Footer } from '@/components/landing/Footer';
import { Header } from '@/components/landing/Header';
import { CoverFallback } from '@/components/cover-fallback';
import { Locale, routing } from '@/i18n/routing';
import { siteDetails } from '@/data/landing/siteDetails';
import { buildHreflangLanguages } from '@/lib/hreflang';
import axios from 'axios';
import type { PublicTrainerProfile } from '@/models/portfolio';
import { ProfileCTA } from './_components/profile-cta';
import { HeroBookButton, StickyMobileBookBar } from './_components/booking-ctas';
import { GalleryViewer } from './_components/gallery-viewer';
import { ShareButton } from './_components/share-button';
import { MapPin, BadgeCheck, Star, Clock, Calendar, XCircle } from 'lucide-react';
import { getSocialMeta, extractHandle } from '@/lib/social-icons';
import { localePrefix, ogLocale } from '@/lib/locale-path';
import { formatPrice } from '@/lib/format-price';

const API_URL = process.env['API_URL_INTERNAL'] ?? process.env['NEXT_PUBLIC_API_URL'] ?? '';

export const revalidate = 60;

// ─── Types ───────────────────────────────────────────────────────────────────

type Props = {
  params: Promise<{ locale: Locale; slug: string }>;
};

// ─── Data fetching ───────────────────────────────────────────────────────────

/**
 * Fetch the public profile. Backend endpoint: GET /api/v1/trainers/by-slug/:slug/portfolio
 * Returns null on 404 (unpublished / not found) or 400 (invalid slug).
 *
 * Wrapped in React cache() so generateMetadata + the page component share one fetch
 * per request — otherwise Instagram traffic doubles backend load.
 */
const fetchProfile = cache(
  async (slug: string, locale: string): Promise<PublicTrainerProfile | null> => {
    try {
      const res = await axios.get<PublicTrainerProfile>(
        `${API_URL}/api/v1/trainers/by-slug/${slug}/portfolio`,
        { headers: { 'Accept-Language': locale } },
      );
      return res.data;
    } catch (err) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;

      if (status === 400 || status === 404) {
        return null;
      }

      if (process.env.NODE_ENV !== 'production') {
        console.error(`[trainer profile] fetch failed for slug=${slug} status=${status}`, err);
      }
      return null;
    }
  },
);

// ─── Metadata ────────────────────────────────────────────────────────────────

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: 'TrainerProfile' });
  const profile = await fetchProfile(slug, locale);

  if (!profile) return {};

  const title = t('meta_title', { name: profile.trainer_name });
  // Pick the most specific description variant available — we only inject
  // location/headline when the trainer actually filled those fields in.
  const rawHeadline = profile.headline?.trim() ?? '';
  const headlineSentence = rawHeadline
    ? rawHeadline.endsWith('.')
      ? rawHeadline
      : `${rawHeadline}.`
    : '';
  const locationParts = [profile.location_city, profile.location_country].filter(
    (part): part is string => Boolean(part && part.trim()),
  );
  const location = locationParts.join(', ');
  let description: string;
  if (headlineSentence && location) {
    description = t('meta_description_with_headline_location', {
      name: profile.trainer_name,
      headline: headlineSentence,
      location,
    });
  } else if (headlineSentence) {
    description = t('meta_description_with_headline', {
      name: profile.trainer_name,
      headline: headlineSentence,
    });
  } else if (location) {
    description = t('meta_description_with_location', {
      name: profile.trainer_name,
      location,
    });
  } else {
    description = t('meta_description_default', { name: profile.trainer_name });
  }
  const canonical = `${siteDetails.siteUrl}${localePrefix(locale)}/trainers/${slug}`;
  const [firstName, ...rest] = (profile.trainer_name ?? '').split(' ');
  const lastName = rest.join(' ');
  const hasProfileImage = Boolean(profile.profile_image_url);

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: buildHreflangLanguages(
        (lang) => `${siteDetails.siteUrl}${localePrefix(lang)}/trainers/${slug}`,
      ),
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'profile',
      siteName: siteDetails.siteName,
      firstName: firstName || undefined,
      lastName: lastName || undefined,
      locale: ogLocale(locale),
      images: hasProfileImage
        ? [{ url: profile.profile_image_url!, width: 400, height: 400, alt: profile.trainer_name }]
        : [
            {
              url: `${siteDetails.siteUrl}/images/mfg-logo.png`,
              width: 512,
              height: 512,
              alt: siteDetails.siteName,
            },
          ],
    },
    twitter: {
      card: 'summary',
      title,
      description,
      ...(hasProfileImage && { images: [profile.profile_image_url!] }),
    },
  };
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default async function TrainerProfilePage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const [t, profile] = await Promise.all([
    getTranslations({ locale, namespace: 'TrainerProfile' }),
    fetchProfile(slug, locale),
  ]);

  if (!profile) notFound();

  const memberYear = profile.member_since ? new Date(profile.member_since).getFullYear() : null;

  const hasGallery = profile.gallery?.length > 0;
  const hasTestimonials = profile.testimonials?.length > 0;
  const hasSocialLinks = profile.social_links?.length > 0;
  const hasTags = profile.tags?.length > 0;
  const hasCertifications = profile.certifications?.length > 0;
  const hasLanguages = profile.languages?.length > 0;
  const hasPricing = profile.price_per_session > 0 || profile.price_per_month > 0;
  const hasCover = Boolean(profile.cover_image_url);
  // Avatar initials fallback when the trainer has no profile photo.
  const initials = profile.trainer_name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const canonical = `${siteDetails.siteUrl}${localePrefix(locale)}/trainers/${slug}`;

  // Specializations come from the trainer's selected tags — never invented.
  const knowsAbout = hasTags ? profile.tags.map((tag) => tag.name) : undefined;

  // Only include real social URLs the trainer added themselves.
  const sameAs = hasSocialLinks ? profile.social_links.map((l) => l.url) : undefined;

  const personId = `${canonical}#person`;
  const personSchema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': personId,
    name: profile.trainer_name,
    jobTitle: profile.headline || 'Personal Trainer',
    description: profile.bio || undefined,
    url: canonical,
    image: profile.profile_image_url || undefined,
    knowsAbout,
    knowsLanguage: hasLanguages ? profile.languages : undefined,
    hasCredential: hasCertifications
      ? profile.certifications.map((cert) => ({
          '@type': 'EducationalOccupationalCredential',
          name: cert,
        }))
      : undefined,
    address:
      profile.location_city || profile.location_country
        ? {
            '@type': 'PostalAddress',
            addressLocality: profile.location_city || undefined,
            addressCountry: profile.location_country || undefined,
          }
        : undefined,
    sameAs,
    makesOffer: hasPricing
      ? {
          '@type': 'Offer',
          price: (profile.price_per_session / 100).toFixed(2),
          priceCurrency: profile.price_currency,
          availability: profile.accepting_clients
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          itemOffered: { '@type': 'Service', name: t('per_session') },
        }
      : undefined,
    worksFor: { '@id': `${siteDetails.siteUrl}/#organization` },
  };

  const profilePageSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${canonical}#profilepage`,
    url: canonical,
    name: profile.trainer_name,
    inLanguage: locale,
    isPartOf: { '@id': `${siteDetails.siteUrl}/#website` },
    mainEntity: { '@id': personId },
    about: { '@id': `${siteDetails.siteUrl}/#software` },
  };

  // Breadcrumb is Home → {Trainer name} because there is no public /trainers index.
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${canonical}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: t('breadcrumb_home'),
        item: `${siteDetails.siteUrl}${localePrefix(locale)}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: profile.trainer_name,
        item: canonical,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(profilePageSchema).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c'),
        }}
      />

      <main className="relative isolate min-h-screen overflow-hidden bg-background pb-24 lg:pb-0">
        {/* ── Background ────────────────────────────────────────────────── */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          {/* Dot grid */}
          <div
            className="absolute inset-0 opacity-[0.025] dark:opacity-[0.04]"
            style={{
              backgroundImage: 'radial-gradient(var(--primary) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />
          {/* Top fade gradient */}
          <div className="absolute inset-x-0 top-0 h-[480px] bg-gradient-to-b from-primary/[0.06] via-primary/[0.02] to-transparent" />
        </div>

        <Header
          locale={locale}
          languageSwitcherTargets={Object.fromEntries(
            routing.locales.map((lang) => [lang, `${localePrefix(lang)}/trainers/${slug}`]),
          )}
        />

        {/* ── Hero ── full-width cover with an overlapping profile photo (mirrors the browse card) */}
        <div
          className={`relative mt-16 w-full border-b border-border bg-gradient-to-br from-primary/25 via-primary/10 to-teal-accent/10 ${
            hasCover ? 'h-56 sm:h-72 lg:h-80' : 'h-32 sm:h-40'
          }`}
        >
          {hasCover ? (
            <Image
              src={profile.cover_image_url!}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
          ) : (
            <CoverFallback />
          )}
          {/* Featured — aligned to the content width */}
          {profile.is_featured && (
            <div className="absolute inset-x-0 top-3 mx-auto flex max-w-5xl justify-end px-4 lg:px-6">
              <span className="inline-flex items-center gap-1 rounded-full bg-card/90 px-2.5 py-1 text-[11px] font-medium text-warning shadow-subtle ring-1 ring-border backdrop-blur">
                <Star className="h-3 w-3 fill-warning" />
                {t('Featured')}
              </span>
            </div>
          )}
        </div>

        <section className="relative z-10 mx-auto max-w-5xl px-4 lg:px-6 pb-6 lg:pb-8">
          {/* Avatar overlaps the cover, name sits beside it */}
          <div className="-mt-12 flex items-end gap-4 sm:-mt-14">
            {profile.profile_image_url ? (
              <Image
                src={profile.profile_image_url}
                alt={profile.trainer_name}
                width={112}
                height={112}
                className="h-24 w-24 shrink-0 rounded-full border-4 border-background bg-card object-cover shadow-card sm:h-28 sm:w-28"
              />
            ) : (
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4 border-background bg-primary shadow-card sm:h-28 sm:w-28">
                <span className="text-3xl font-normal text-primary-foreground">{initials}</span>
              </div>
            )}
            <h1 className="flex min-w-0 items-center gap-2 pb-2 text-2xl lg:text-3xl font-normal tracking-tight text-foreground font-[family-name:var(--font-display)]">
              <span className="min-w-0 truncate">{profile.trainer_name}</span>
              {profile.is_verified && (
                <BadgeCheck className="h-5 w-5 shrink-0 text-primary" aria-label={t('Verified')} />
              )}
            </h1>
          </div>

          {/* Headline */}
          {profile.headline && (
            <p className="mt-4 text-sm lg:text-base text-foreground/80 leading-relaxed">
              {profile.headline}
            </p>
          )}

          {/* Location · Accepting clients */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
            {profile.location_city && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {profile.location_city}
                {profile.location_country && `, ${profile.location_country}`}
              </span>
            )}
            {profile.accepting_clients ? (
              <span className="inline-flex items-center gap-1.5 text-teal-accent font-medium">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-accent opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-teal-accent" />
                </span>
                {t('Accepting clients')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <XCircle className="h-3.5 w-3.5 shrink-0" />
                {t('Not accepting')}
              </span>
            )}
          </div>

          {/* Inline stat row */}
          {(profile.years_of_experience > 0 || memberYear) && (
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
              {profile.years_of_experience > 0 && (
                <span className="inline-flex items-baseline gap-1.5">
                  <span className="text-base font-medium tabular-nums text-foreground">
                    {profile.years_of_experience}
                  </span>
                  <span className="text-muted-foreground">
                    {t('years_exp', { count: profile.years_of_experience }).replace(/^\d+\s*/, '')}
                  </span>
                </span>
              )}
              {memberYear && (
                <>
                  {profile.years_of_experience > 0 && (
                    <span className="text-border" aria-hidden>
                      ·
                    </span>
                  )}
                  <span className="text-muted-foreground">
                    {t('member_since', { year: memberYear })}
                  </span>
                </>
              )}
            </div>
          )}

          {/* Social icons + Share — same row */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {hasSocialLinks &&
              profile.social_links.map((link) => {
                const meta = getSocialMeta(link.platform);
                const Icon = meta.icon;
                return (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={meta.label}
                    title={extractHandle(link.platform, link.url)}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-primary hover:border-primary/30 hover:bg-primary/5 transition-colors"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            <ShareButton
              url={canonical}
              slug={slug}
              locale={locale}
              trainerName={profile.trainer_name}
              headline={profile.headline ?? undefined}
              labels={{
                share: t('share'),
                copyLink: t('share_copy_link'),
                copied: t('share_copied'),
                shareOn: t('share_on'),
                storyCard: t('story_card'),
                storyCardDownloading: t('story_card_downloading'),
              }}
            />
          </div>
        </section>

        {/* Divider */}
        <div className="mx-auto max-w-5xl px-4 lg:px-6">
          <div className="h-px bg-border" />
        </div>

        {/* ── Body: 2-column on lg+ (text sections + sidebar) ──────────── */}
        <div className="mx-auto max-w-5xl px-4 lg:px-6 pt-6 lg:pt-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-8 lg:gap-10">
          {/* Main column — text sections */}
          <div className="space-y-6 min-w-0">
            {/* About */}
            {profile.bio && (
              <section>
                <SectionHeading title={t('About')} />
                <p className="text-[15px] text-foreground/90 leading-relaxed whitespace-pre-line">
                  {profile.bio}
                </p>
              </section>
            )}

            {/* Specialties — compact chips matching the browse card */}
            {hasTags && (
              <section>
                <SectionHeading title={t('Specialties')} />
                <div className="flex flex-wrap gap-2">
                  {profile.tags.map((tag) => (
                    <span
                      key={tag.id}
                      className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground ring-1 ring-inset ring-border transition-colors hover:text-foreground"
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Qualifications — single dl card */}
            {(hasCertifications || hasLanguages) && (
              <section>
                <SectionHeading title={t('Qualifications')} />
                <dl className="rounded-xl border border-border bg-card shadow-subtle p-4 grid grid-cols-1 sm:grid-cols-[140px_minmax(0,1fr)] gap-x-6 gap-y-4 text-sm">
                  {hasCertifications && (
                    <>
                      <dt className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground self-start pt-0.5">
                        {t('Certifications')}
                      </dt>
                      <dd className="text-foreground">
                        <ul className="flex flex-wrap gap-x-3 gap-y-1.5">
                          {profile.certifications.map((cert, i) => (
                            <li key={i} className="inline-flex items-center gap-2">
                              {i > 0 && (
                                <span className="text-border" aria-hidden>
                                  ·
                                </span>
                              )}
                              {cert}
                            </li>
                          ))}
                        </ul>
                      </dd>
                    </>
                  )}
                  {hasLanguages && (
                    <>
                      <dt className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground self-start pt-0.5">
                        {t('Languages')}
                      </dt>
                      <dd className="text-foreground">
                        <ul className="flex flex-wrap gap-x-3 gap-y-1.5">
                          {profile.languages.map((lang, i) => (
                            <li key={i} className="inline-flex items-center gap-2">
                              {i > 0 && (
                                <span className="text-border" aria-hidden>
                                  ·
                                </span>
                              )}
                              {lang}
                            </li>
                          ))}
                        </ul>
                      </dd>
                    </>
                  )}
                </dl>
              </section>
            )}

            {/* Testimonials */}
            {hasTestimonials && (
              <section>
                <SectionHeading title={t('Testimonials')} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {profile.testimonials.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-border bg-card shadow-card p-4"
                    >
                      <p className="text-sm text-foreground/90 leading-relaxed mb-3">
                        &ldquo;{item.quote}&rdquo;
                      </p>
                      <div className="flex items-center gap-2.5">
                        {item.photo_url ? (
                          <Image
                            src={item.photo_url}
                            alt={item.client_name}
                            width={28}
                            height={28}
                            className="rounded-full object-cover ring-1 ring-border"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary">
                            {item.client_name[0]?.toUpperCase()}
                          </div>
                        )}
                        <span className="text-xs font-medium text-foreground">
                          {item.client_name}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* ── Sticky sidebar ────────────────────────────────────────────── */}
          <aside className="lg:sticky lg:top-24 self-start space-y-4">
            <div className="rounded-xl border border-border bg-card shadow-subtle overflow-hidden">
              {/* Subtle gradient header strip */}
              <div className="h-1 w-full bg-gradient-to-r from-primary/60 via-teal-accent/40 to-primary/20" />

              <div className="p-4">
                {/* Price */}
                {hasPricing && (
                  <div className="mb-4 space-y-2">
                    {profile.price_per_session > 0 && (
                      <div className="flex items-baseline justify-between gap-2 rounded-lg bg-secondary/60 px-3 py-2">
                        <span className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                          {formatPrice(profile.price_per_session, profile.price_currency, locale)}
                        </span>
                        <span className="text-xs text-muted-foreground">{t('per_session')}</span>
                      </div>
                    )}
                    {profile.price_per_month > 0 && (
                      <div className="flex items-baseline justify-between gap-2 rounded-lg bg-secondary/60 px-3 py-2">
                        <span className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                          {formatPrice(profile.price_per_month, profile.price_currency, locale)}
                        </span>
                        <span className="text-xs text-muted-foreground">{t('per_month')}</span>
                      </div>
                    )}
                    {profile.session_duration_minutes > 0 && profile.price_per_session > 0 && (
                      <p className="px-1 text-xs text-muted-foreground inline-flex items-center gap-1.5">
                        <Clock className="h-3 w-3" />
                        {t('session_duration', { minutes: profile.session_duration_minutes })}
                      </p>
                    )}
                  </div>
                )}

                {/* CTA */}
                {profile.accepting_clients ? (
                  <div className="w-full [&>*]:w-full">
                    <HeroBookButton trainerId={profile.trainer_id} slug={slug} locale={locale} />
                  </div>
                ) : (
                  <button
                    disabled
                    className="w-full rounded-full bg-muted text-muted-foreground px-4 py-2.5 text-sm cursor-not-allowed"
                  >
                    {t('Not accepting')}
                  </button>
                )}

                {/* Trust strip */}
                <ul className="mt-4 space-y-2.5 border-t border-border pt-4 text-xs text-muted-foreground">
                  {profile.accepting_clients && (
                    <li className="flex items-center gap-2 font-medium text-teal-accent">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-accent opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-teal-accent" />
                      </span>
                      {t('Accepting clients')}
                    </li>
                  )}
                  {profile.is_verified && (
                    <li className="flex items-center gap-2">
                      <BadgeCheck className="h-3.5 w-3.5 text-primary shrink-0" />
                      {t('Verified')}
                    </li>
                  )}
                  {memberYear && (
                    <li className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      {t('member_since', { year: memberYear })}
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </aside>
        </div>

        {/* ── Gallery — full width, outside 2-col grid ──────────────────── */}
        {hasGallery && (
          <div className="mx-auto max-w-5xl px-4 lg:px-6 pt-8 lg:pt-10 pb-2">
            <SectionHeading title={t('Gallery')} />
            <GalleryViewer
              assets={[...profile.gallery].sort(
                (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
              )}
            />
          </div>
        )}

        {/* ── Bottom CTA ────────────────────────────────────────────────── */}
        <div className="mx-auto max-w-5xl px-4 lg:px-6 py-8 lg:py-12">
          <ProfileCTA
            trainerName={profile.trainer_name}
            trainerId={profile.trainer_id}
            slug={slug}
            locale={locale}
          />
        </div>
      </main>

      <Footer locale={locale} />

      {/* Booking bar; on phones the "Get the app" banner, shown on every profile (#209) */}
      <StickyMobileBookBar
        trainerId={profile.trainer_id}
        slug={slug}
        locale={locale}
        trainerName={profile.trainer_name}
        acceptingClients={profile.accepting_clients}
        priceDisplay={
          hasPricing ? formatPrice(profile.price_per_session, profile.price_currency, locale) : null
        }
      />
    </>
  );
}

// ─── Shared components ───────────────────────────────────────────────────────

function SectionHeading({ title, eyebrow }: { title: string; eyebrow?: string }) {
  return (
    <div className="mb-3">
      {eyebrow && (
        <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground mb-1.5">
          {eyebrow}
        </p>
      )}
      <h2 className="text-lg lg:text-xl font-normal tracking-tight text-foreground font-[family-name:var(--font-display)]">
        {title}
      </h2>
    </div>
  );
}
