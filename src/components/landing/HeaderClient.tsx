'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Link } from '@/i18n/routing';
import { Container } from './Container';
import { Menu, UserRound, X } from 'lucide-react';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ModeToggle } from '@/components/app-theme-mode-picker';
import { AppLogo } from '@/components/app-logo';

type MenuItem = {
  text: string;
  url: string;
  label: string;
};

type HeaderLabels = {
  mainNavigation: string;
  home: string;
  logoAlt: string;
  badge: string;
  badgeAria: string;
  signIn: string;
  signInAria: string;
  openMenu: string;
  closeMenu: string;
  mobileMenu: string;
  toggleTheme: string;
};

type LanguageSwitcherLabels = {
  language: string;
  locales: Record<string, string>;
};

type LocaleTargets = Partial<Record<string, string>>;

interface HeaderClientProps {
  siteName: string;
  logoUrl?: string;
  menuItems: MenuItem[];
  labels: HeaderLabels;
  languageSwitcherLabels: LanguageSwitcherLabels;
  languageSwitcherTargets?: LocaleTargets;
  hideSignIn?: boolean;
}

export function HeaderClient({
  siteName,
  logoUrl,
  menuItems,
  labels,
  languageSwitcherLabels,
  languageSwitcherTargets,
  hideSignIn,
}: HeaderClientProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();
  const stripLocale = (path: string) => path.replace(/^\/(en|hr)(?=\/|$)/, '') || '/';
  const currentPath = stripLocale(pathname ?? '/');
  const isActive = (url: string) => {
    if (url.startsWith('/#')) return false;
    const normalized = stripLocale(url);
    if (normalized === '/') return currentPath === '/';
    return currentPath === normalized || currentPath.startsWith(`${normalized}/`);
  };

  return (
    <header
      className="fixed top-0 right-0 left-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md"
      role="banner"
    >
      <Container>
        <nav
          className="flex items-center justify-between h-16"
          role="navigation"
          aria-label={labels.mainNavigation}
        >
          <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={labels.home}>
            {logoUrl && <AppLogo width={40} height={40} className="h-10 w-10 shrink-0" />}
            <span className="truncate text-lg font-normal text-foreground sm:text-xl">
              {siteName}
            </span>
          </Link>

          <ul className="hidden items-center gap-7 lg:flex" role="menubar">
            {menuItems.map((item) => {
              const active = isActive(item.url);
              return (
                <li key={item.url} role="none">
                  <Link
                    href={item.url}
                    className={`relative text-sm transition-colors ${
                      active
                        ? 'font-medium text-foreground'
                        : 'font-normal text-muted-foreground hover:text-foreground'
                    }`}
                    role="menuitem"
                    aria-label={item.label}
                    aria-current={active ? 'page' : undefined}
                  >
                    {item.text}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-primary"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="hidden lg:flex items-center gap-4">
            <LanguageSwitcher
              labels={languageSwitcherLabels}
              localeTargets={languageSwitcherTargets}
            />
            <ModeToggle className="h-9 w-9 shrink-0" ariaLabel={labels.toggleTheme} />
            {!hideSignIn && (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-1.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
                aria-label={labels.signInAria}
              >
                <UserRound className="h-4 w-4" aria-hidden="true" />
                {labels.signIn}
              </Link>
            )}
          </div>

          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="rounded-full p-2 text-foreground transition-colors hover:bg-muted lg:hidden"
            aria-label={isMenuOpen ? labels.closeMenu : labels.openMenu}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
          >
            {isMenuOpen ? (
              <X className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Menu className="h-6 w-6" aria-hidden="true" />
            )}
          </button>
        </nav>

        {isMenuOpen && (
          <div
            id="mobile-menu"
            className="border-t border-border py-4 lg:hidden"
            role="menu"
            aria-label={labels.mobileMenu}
          >
            <ul className="flex flex-col gap-4">
              {menuItems.map((item) => (
                <li key={item.url} role="none">
                  <Link
                    href={item.url}
                    onClick={() => setIsMenuOpen(false)}
                    className="block rounded-lg px-2 py-2 text-sm font-normal text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    role="menuitem"
                    aria-label={item.label}
                  >
                    {item.text}
                  </Link>
                </li>
              ))}
              <li className="space-y-4 border-t border-border pt-4" role="none">
                <span
                  className="inline-flex max-w-full items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-normal text-primary"
                  aria-label={labels.badgeAria}
                >
                  <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
                  </span>
                  <span className="break-words">{labels.badge}</span>
                </span>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <LanguageSwitcher
                      labels={languageSwitcherLabels}
                      localeTargets={languageSwitcherTargets}
                    />
                    <ModeToggle className="h-9 w-9 shrink-0" ariaLabel={labels.toggleTheme} />
                  </div>
                  {!hideSignIn && (
                    <Link
                      href="/login"
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-sm font-normal text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      role="menuitem"
                      aria-label={labels.signInAria}
                    >
                      <UserRound className="h-4 w-4" aria-hidden="true" />
                      {labels.signIn}
                    </Link>
                  )}
                </div>
              </li>
            </ul>
          </div>
        )}
      </Container>
    </header>
  );
}
