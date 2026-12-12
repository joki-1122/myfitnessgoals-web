// Layout for unauthenticated routes (login, register, etc.)
import { Metadata, Viewport } from 'next';
import { ReactNode } from 'react';
import { AppLogo } from '@/components/app-logo';
import { AppName } from '@/components/app-name';
import { Link } from '@/i18n/routing';
import { FiArrowLeft, FiSmartphone, FiMonitor, FiShield } from 'react-icons/fi';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AuthFooter } from './_components/auth-footer';

interface AuthLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

// The on-screen keyboard shrinks the page instead of covering it (Chrome Android), so
// the auth forms can scroll every field above the keyboard (#201)
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  interactiveWidget: 'resizes-content',
};

export default async function AuthLayout({ children, params }: AuthLayoutProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Login');

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Brand "doorway"
          Deep brand gradient (same cta-gradient as the primary conversion surface),
          fixed dark in BOTH themes so it reads as a distinct, focused space — not the
          airy marketing hero. All content is styled light-on-dark accordingly. */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[55%] relative overflow-hidden bg-cta-gradient border-r border-white/10">
        {/* Depth — brand glows tuned for a deep base */}
        <div className="absolute inset-0">
          <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-teal-accent/15 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-white/10 rounded-full blur-3xl" />

          {/* Grid pattern overlay — kept subtle */}
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: `linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px),
                                            linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)`,
              backgroundSize: '60px 60px',
            }}
          />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between p-12 xl:p-16 w-full">
          {/* Top - Logo
              On the deep panel the multi-tone mark muddies, so it sits on a light
              rounded "app tile" — crisp, and it reinforces the entering-the-app feel. */}
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3 group">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white shadow-lg shadow-black/20 ring-1 ring-white/20 transition-transform duration-200 group-hover:scale-[1.03]">
                <AppLogo width={44} height={44} className="h-11 w-11" />
              </span>
              <span className="text-white/90 font-normal text-lg tracking-tight">
                <AppName />
              </span>
            </Link>
          </div>

          {/* Center - Main Message */}
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-sm font-normal text-white backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-accent opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-accent"></span>
                </span>
                <span>{t('hero_coming_soon')}</span>
              </div>
              <h1 className="text-white text-4xl xl:text-5xl font-[family-name:var(--font-display)] leading-tight tracking-tight">
                {t('hero_title_transform')}
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-accent to-white">
                  {t('hero_title_highlight')}
                </span>
              </h1>
            </div>
            <p className="text-white/70 text-lg max-w-md leading-relaxed font-light">
              {t('hero_description')}
            </p>

            {/* Features Row */}
            <div className="flex gap-8 pt-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 ring-1 ring-white/10 rounded-lg">
                  <FiSmartphone className="w-5 h-5 text-teal-accent" />
                </div>
                <div>
                  <p className="text-white font-light text-sm">{t('hero_feature_mobile')}</p>
                  <p className="text-white/60 text-xs">{t('hero_feature_mobile_desc')}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 ring-1 ring-white/10 rounded-lg">
                  <FiMonitor className="w-5 h-5 text-teal-accent" />
                </div>
                <div>
                  <p className="text-white font-light text-sm">{t('hero_feature_web')}</p>
                  <p className="text-white/60 text-xs">{t('hero_feature_web_desc')}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 ring-1 ring-white/10 rounded-lg">
                  <FiShield className="w-5 h-5 text-teal-accent" />
                </div>
                <div>
                  <p className="text-white font-light text-sm">{t('hero_feature_secure')}</p>
                  <p className="text-white/60 text-xs">{t('hero_feature_secure_desc')}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom - Quote */}
          <div className="space-y-4">
            <div className="w-12 h-px bg-white/25" />
            <blockquote className="text-white/65 italic text-sm max-w-sm">
              &ldquo;{t('hero_quote')}&rdquo;
            </blockquote>
          </div>
        </div>
      </div>

      {/* Right Panel - Form Section */}
      <div className="w-full lg:w-1/2 xl:w-[45%] flex flex-col bg-card dark:bg-card">
        {/* Back to Home Link */}
        <div className="p-6 sm:p-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <FiArrowLeft className="w-4 h-4" />
            {t('Back to home')}
          </Link>
        </div>

        <div className="flex-1 flex items-center justify-center p-6 sm:p-12 pt-0">
          <div className="w-full max-w-md">
            {/* Mobile Logo */}
            <div className="flex lg:hidden items-center justify-center gap-3 mb-12">
              <Link href="/" className="flex items-center gap-3">
                <AppLogo width={56} height={56} className="h-14 w-14 shrink-0" />
                <span className="text-foreground font-light text-2xl tracking-tight">
                  <AppName />
                </span>
              </Link>
            </div>

            {children}

            {/* Footer Links */}
            <AuthFooter />
          </div>
        </div>
      </div>
    </div>
  );
}
