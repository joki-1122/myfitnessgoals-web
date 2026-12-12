import { ReactNode } from 'react';

interface NotFoundContentProps {
  /**
   * Optional brand logo rendered above the eyebrow. Host shells that already
   * show a logo in their chrome (marketing header, app sidebar) leave this
   * unset; shells without chrome — notably the root document 404 — pass one
   * so the page never renders as bare unbranded text.
   */
  logo?: ReactNode;
  /** Large numeric eyebrow above the headline (defaults to "404"). */
  eyebrow?: string;
  /** Headline — typically "Page not found". */
  title: string;
  /** Supporting paragraph explaining what happened and how to recover. */
  description: string;
  /** One or more pre-rendered CTA elements (Links). Rendered in a row on desktop, stacked on mobile. */
  ctas: ReactNode;
  /** Optional className for the outer wrapper to compose layout/padding with the host shell. */
  className?: string;
}

/**
 * Branded 404 visual used across the locale landing routes, the authenticated
 * app shell, and the admin shell. Renders only the central content — host
 * layouts decide whether to wrap it in the marketing header/footer, the
 * sidebar shell, or the admin chrome.
 */
export function NotFoundContent({
  logo,
  eyebrow = '404',
  title,
  description,
  ctas,
  className = '',
}: NotFoundContentProps) {
  return (
    <div className={`flex w-full items-center justify-center ${className}`}>
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:py-20 lg:py-24">
        {logo && <div className="mb-8 flex justify-center">{logo}</div>}
        <p
          className="font-display text-7xl leading-none text-primary sm:text-8xl"
          aria-hidden="true"
        >
          {eyebrow}
        </p>
        <h1 className="mt-6 text-3xl font-light tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="mt-4 text-base font-light leading-7 text-muted-foreground sm:text-lg">
          {description}
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
          {ctas}
        </div>
      </div>
    </div>
  );
}

/**
 * Tailwind class strings for the two pill button variants used by 404 CTAs.
 * Centralised so the locale, app, and admin 404 pages stay visually in sync.
 */
export const notFoundCtaClasses = {
  primary:
    'inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-base font-normal text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
  secondary:
    'inline-flex items-center justify-center rounded-full border border-border bg-card px-6 py-3 text-base font-normal text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
} as const;
