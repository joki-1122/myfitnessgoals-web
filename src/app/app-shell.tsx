import { Geist, Geist_Mono, DM_Serif_Display } from 'next/font/google';
import { ReactNode, Suspense } from 'react';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from 'sonner';
import { NavigationProgress } from '@/components/navigation-progress';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const dmSerifDisplay = DM_Serif_Display({
  variable: '--font-display',
  subsets: ['latin'],
  weight: '400',
});

export const appMetadata = {
  metadataBase: new URL('https://www.myfitnessgoals.app'),
  title: {
    default: 'MyFitnessGoals — Workout Tracker & Personal Training Platform',
    template: '%s | MyFitnessGoals',
  },
  applicationName: 'MyFitnessGoals',
  appleWebApp: {
    title: 'MyFitnessGoals',
    statusBarStyle: 'default',
  },
  description:
    'Track workouts, build routines, monitor progress, and manage trainer-client coaching with MyFitnessGoals.',
  formatDetection: {
    telephone: false,
  },
  // Icons are auto-emitted by Next.js from `src/app/icon.png` (512x512) and
  // `src/app/apple-icon.png` (180x180) via the file-based metadata convention.
  // Previously this block pointed at `/images/mfg-logo.png` — a 1024x1024
  // image where the mark only fills ~30% of the canvas. Google scales the
  // whole frame down to 32x32, so the brand mark ended up tiny inside a
  // sea of whitespace. The auto-emitted icons use the already-tightly-cropped
  // `src/app/icon.png` instead, which stays recognisable at favicon sizes.
  // See: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/app-icons
  robots: {
    index: true,
    follow: true,
    googleBot: {
      'max-image-preview': 'large' as const,
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website' as const,
    siteName: 'MyFitnessGoals',
    // No `locale:` field here on purpose. Next.js replaces (not merges) the
    // whole `openGraph` block when a page-level `generateMetadata` defines
    // its own — but a root-level locale value still leaks into pages that
    // do not set `openGraph` themselves, and mis-tags one locale's content
    // as the other. Every page-level openGraph in this app sets locale via
    // `ogLocale(locale)` from `@/lib/locale-path`.
    //
    // Default OG image points at the HR opengraph-image route. HR is the
    // default locale (no URL prefix) under `localePrefix: 'as-needed'`, so
    // the bare `/opengraph-image` URL renders the HR variant. Page-level
    // metadata still overrides this with locale-specific imagery where it
    // matters.
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'MyFitnessGoals — Workout Tracker & Personal Training Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image' as const,
    title: 'MyFitnessGoals — Workout Tracker & Personal Training Platform',
    description:
      'Track workouts, build routines, monitor progress, and manage trainer-client coaching with MyFitnessGoals.',
    images: ['/opengraph-image'],
  },
};

export function AppDocumentBody({ children }: { children: ReactNode }) {
  return (
    <body
      className={`${geistSans.variable} ${geistMono.variable} ${dmSerifDisplay.variable} antialiased`}
    >
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        {children}
        <Toaster position="top-right" />
      </ThemeProvider>
    </body>
  );
}
