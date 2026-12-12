import { getTranslations } from 'next-intl/server';
import { siteDetails } from '@/data/landing/siteDetails';
import { getSeoToolsIndexPath } from '@/data/tools';
import { Locale } from '@/i18n/routing';
import { HeaderClient } from './HeaderClient';

interface HeaderProps {
  locale: string;
  languageSwitcherTargets?: Partial<Record<string, string>>;
}

export async function Header({ locale, languageSwitcherTargets }: HeaderProps) {
  const t = await getTranslations({ locale, namespace: 'Landing' });
  const typedLocale = locale as Locale;
  const toolsPath = getSeoToolsIndexPath(typedLocale).replace(`/${locale}`, '');

  return (
    <HeaderClient
      siteName={siteDetails.siteName}
      logoUrl={siteDetails.logoUrl}
      menuItems={[
        { text: t('menu.features'), url: '/#features', label: t('navigation.features_aria') },
        { text: t('menu.blog'), url: '/blog', label: t('navigation.blog_aria') },
        { text: t('menu.tools'), url: toolsPath, label: t('navigation.tools_aria') },
        { text: t('menu.faq'), url: '/#faq', label: t('navigation.faq_aria') },
        { text: t('menu.contact'), url: '/#contact', label: t('navigation.contact_aria') },
      ]}
      labels={{
        mainNavigation: t('navigation.main'),
        home: t('navigation.home', { siteName: siteDetails.siteName }),
        logoAlt: t('navigation.logo_alt', { siteName: siteDetails.siteName }),
        badge: t('hero.badge'),
        badgeAria: t('navigation.badge_aria', { siteName: siteDetails.siteName }),
        signIn: t('menu.sign_in'),
        signInAria: t('navigation.sign_in_aria', { siteName: siteDetails.siteName }),
        openMenu: t('navigation.open_menu'),
        closeMenu: t('navigation.close_menu'),
        mobileMenu: t('navigation.mobile_menu'),
        toggleTheme: t('navigation.toggle_theme'),
      }}
      languageSwitcherLabels={{
        language: t('language_switcher.language'),
        locales: {
          en: t('language_switcher.en'),
          hr: t('language_switcher.hr'),
        },
      }}
      languageSwitcherTargets={languageSwitcherTargets}
    />
  );
}
