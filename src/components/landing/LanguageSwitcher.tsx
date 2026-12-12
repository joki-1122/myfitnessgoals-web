'use client';

import { useState, useRef, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { Check } from 'lucide-react';
import { LANGUAGES, setLocaleCookieClient } from '@/lib/locale-cookie';
import { localePrefix } from '@/lib/locale-path';
import { routing } from '@/i18n/routing';

// Strips a leading non-default-locale prefix (e.g. `/en`) so the bare path
// can be re-prefixed for the chosen locale. The HR default locale has no
// prefix, so the regex only matches non-default locales.
const nonDefaultLocales = routing.locales.filter((l) => l !== routing.defaultLocale);
const localePattern =
  nonDefaultLocales.length > 0 ? new RegExp(`^/(${nonDefaultLocales.join('|')})(?=/|$)`) : null;

interface LanguageSwitcherProps {
  labels: {
    language: string;
    locales: Record<string, string>;
  };
  localeTargets?: Partial<Record<string, string>>;
}

export function LanguageSwitcher({ labels, localeTargets }: LanguageSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const locale = useLocale();

  const currentLanguage = LANGUAGES.find((lang) => lang.code === locale);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLanguageChange = (langCode: string) => {
    if (langCode === locale) {
      setIsOpen(false);
      return;
    }

    setLocaleCookieClient(langCode);

    // Hard navigation required: static builds on Vercel don't re-render
    // the locale layout during soft client-side navigation, leaving
    // NextIntlClientProvider with stale messages.
    const pathWithoutLocale = localePattern
      ? window.location.pathname.replace(localePattern, '') || '/'
      : window.location.pathname || '/';
    const search = window.location.search;
    const hash = window.location.hash;
    // Compose the target path using `localePrefix`: the default locale (HR)
    // serves at the bare path (`pathWithoutLocale` as-is), non-default locales
    // get the `/<lang>` prefix back. A page-supplied override (e.g. tools
    // index swaps between `/alati` and `/en/tools`) wins when present.
    const prefix = localePrefix(langCode);
    const targetPath =
      localeTargets?.[langCode] ??
      (pathWithoutLocale === '/' ? prefix || '/' : `${prefix}${pathWithoutLocale}`);
    window.location.href = `${targetPath}${search}${hash}`;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-9 w-9 items-center justify-center rounded-full text-base transition-colors hover:bg-muted"
        aria-label={`${labels.language}: ${labels.locales[locale] ?? currentLanguage?.name}`}
        title={labels.locales[locale] ?? currentLanguage?.name}
      >
        <span aria-hidden="true">{currentLanguage?.flag}</span>
      </button>

      {isOpen && (
        <div className="absolute left-0 z-50 mt-2 w-48 rounded-lg border border-border bg-card py-1 shadow-card sm:right-0 sm:left-auto">
          {LANGUAGES.map((language) => (
            <button
              key={language.code}
              onClick={() => handleLanguageChange(language.code)}
              className="flex w-full items-center justify-between px-4 py-2 text-sm text-foreground transition-colors hover:bg-muted"
            >
              <span className="flex items-center gap-2">
                <span>{language.flag}</span>
                <span>{language.name}</span>
              </span>
              {locale === language.code && <Check className="h-4 w-4 text-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
