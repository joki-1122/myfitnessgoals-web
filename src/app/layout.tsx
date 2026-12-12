import type { ReactNode } from 'react';
import './globals.css';
import { appMetadata } from './app-shell';

/**
 * Root layout — intentionally a pass-through.
 *
 * The app uses the **multi-root layout** pattern: each top-level segment
 * (`[locale]`, `(main)`, `admin`) ships its own `<html>` + `<body>` via
 * `app-shell.AppDocumentBody`, because the locale, theme provider setup,
 * and JSON-LD differ per shell. Putting `<html>` here would collide with
 * those.
 *
 * However, Next.js requires a root layout to exist for `app/not-found.tsx`
 * to be rendered for unmatched URLs (otherwise the build fails with
 * "not-found.tsx doesn't have a root layout"). This file is the minimal
 * passthrough that satisfies that requirement — the root `not-found.tsx`
 * provides its own `<html>` + `<body>` shell since this layout doesn't.
 *
 * Metadata defaults live here so the not-found page (and any future root-
 * level pages) inherit the same OpenGraph / Twitter / icon configuration
 * as the rest of the app.
 */
export const metadata = appMetadata;

export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
