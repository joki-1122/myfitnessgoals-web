'use client';

import {
  Briefcase,
  Check,
  FileText,
  LucideBicepsFlexed,
  Settings,
  ListOrdered,
  Users,
  Home,
  Dumbbell,
  Handshake,
  UserSearch,
  Globe,
  Moon,
  Sun,
  LogOut,
  BarChart2,
  CreditCard,
  MessageSquare,
  CalendarDays,
  Trophy,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { AppLogo } from '@/components/app-logo';
import { AppName } from '@/components/app-name';
import { useLocale, useTranslations } from 'next-intl';
import { clearAuthStorage } from '@/lib/auth-utils';
import { LANGUAGES, setLocaleCookieClient } from '@/lib/locale-cookie';
import { useProfile } from '@/context/profile-context';
import { getHomeRoute } from '@/lib/account-utils';
import { useContext } from 'react';
import { ChatContext } from '@/context/chat-context';
import { countUnread } from '@/lib/chat-utils';
import { cn } from '@/lib/utils';

// Trainer menu items
const trainerMainItems = [
  { title: 'Dashboard', url: '/home', icon: Home },
  { title: 'Exercises', url: '/exercise', icon: LucideBicepsFlexed },
  { title: 'Routines', url: '/routines', icon: ListOrdered },
  { title: 'Programs', url: '/programs', icon: CalendarDays },
  { title: 'Chat', url: '/chat', icon: MessageSquare },
];

const trainerDataItems = [{ title: 'MyStats', url: '/workouts', icon: BarChart2 }];

const trainerManagementItemsBase = [
  { title: 'Portfolio', url: '/portfolio', icon: Briefcase },
  { title: 'Contracts', url: '/contract', icon: FileText },
  { title: 'MyClients', url: '/trainer', icon: Users },
  { title: 'AffiliateProgram', url: '/affiliate', icon: Handshake },
];

const trainerBillingItem = { title: 'Billing', url: '/billing', icon: CreditCard };

// Athlete menu items
const athleteMainItems = [
  { title: 'Dashboard', url: '/client/home', icon: Home },
  { title: 'MyCalendar', url: '/client/calendar', icon: CalendarDays },
  { title: 'MyRecords', url: '/client/records', icon: Trophy },
  { title: 'Exercises', url: '/exercise', icon: LucideBicepsFlexed },
  { title: 'Routines', url: '/client/routines', icon: ListOrdered },
  { title: 'MyWorkouts', url: '/client/workouts', icon: Dumbbell },
  { title: 'Chat', url: '/chat', icon: MessageSquare },
];

const athleteManagementItems = [
  { title: 'Trainers', url: '/trainers', icon: UserSearch },
  { title: 'Contracts', url: '/contract', icon: FileText },
];

const settingsItems = [{ title: 'Settings', url: '/settings', icon: Settings }];

type NavItemType = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
};

export function AppSidebar() {
  const t = useTranslations('Sidebar');
  const tGlobal = useTranslations();
  const pathname = usePathname();
  const router = useRouter();
  const { accountType, hasFreeAccess, profileLoaded, pendingContracts } = useProfile();
  const { theme, setTheme } = useTheme();
  const chatCtx = useContext(ChatContext);
  const chatUnreadCount = chatCtx ? countUnread(chatCtx.chats) : 0;

  // Dynamic count badges keyed by route — add an entry here instead of a new
  // special case inside NavItem
  const navBadges: Record<string, { count: number; className: string }> = {
    '/contract': { count: pendingContracts, className: 'bg-primary text-primary-foreground' },
    '/chat': { count: chatUnreadCount, className: 'bg-destructive text-destructive-foreground' },
  };

  const locale = useLocale();

  const changeLanguage = (lang: string) => {
    setLocaleCookieClient(lang);
    router.refresh();
  };

  const handleLogout = () => {
    clearAuthStorage();
    router.push('/login');
  };

  const homeRoute = getHomeRoute(accountType);
  const mainItems = accountType === 'athlete' ? athleteMainItems : trainerMainItems;
  // Billing is only added once we have a confirmed profile load AND the trainer
  // does not have admin-granted free access. We default to "hidden" while the
  // profile is loading to avoid a one-frame flash for free-access trainers.
  const showBillingItem = accountType === 'trainer' && profileLoaded && !hasFreeAccess;
  const managementItems =
    accountType === 'athlete'
      ? athleteManagementItems
      : showBillingItem
        ? [...trainerManagementItemsBase, trainerBillingItem]
        : trainerManagementItemsBase;

  const currentLanguage = LANGUAGES.find((lang) => lang.code === locale);

  const isActive = (url: string) => {
    if (url === '/home') return pathname === '/home' || pathname === '/';
    if (url === '/client/home') return pathname === '/client/home';
    return pathname.startsWith(url);
  };

  const NavItem = ({ item }: { item: NavItemType }) => {
    const active = isActive(item.url);
    const badge = navBadges[item.url];

    return (
      <SidebarMenuItem>
        <SidebarMenuButton asChild isActive={active} tooltip={t(item.title)}>
          <Link href={item.url}>
            <item.icon />
            <span>{t(item.title)}</span>
            {badge && badge.count > 0 && (
              <span
                className={cn(
                  'flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-medium leading-none',
                  badge.className,
                )}
              >
                {badge.count > 99 ? '99+' : badge.count}
              </span>
            )}
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-border/40 shadow-[1px_0_10px_rgba(19,33,46,0.04)]"
    >
      <SidebarHeader className="h-16 !p-1.5">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              size="lg"
              className="h-12 group-data-[collapsible=icon]:!h-12 hover:!bg-transparent active:!bg-transparent"
            >
              <Link href={homeRoute}>
                <AppLogo width={32} height={32} className="h-8 w-8 shrink-0" />
                <span className="truncate text-lg font-normal text-foreground">
                  <AppName />
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-normal text-muted-foreground/70">
            {t('Main')}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainItems.map((item) => (
                <NavItem key={item.title} item={item} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {accountType === 'trainer' && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-normal text-muted-foreground/70">
              {t('MyData')}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {trainerDataItems.map((item) => (
                  <NavItem key={item.title} item={item} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-normal text-muted-foreground/70">
            {t('Management')}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {managementItems.map((item) => (
                <NavItem key={item.title} item={item} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-normal text-muted-foreground/70">
            {t('Preferences')}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {settingsItems.map((item) => (
                <NavItem key={item.title} item={item} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border/40">
        <SidebarMenu>
          {/* Language Picker */}
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton tooltip={tGlobal('Select Language')}>
                  <Globe />
                  <span>{currentLanguage?.name ?? 'Language'}</span>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="right" align="end" className="w-40">
                <DropdownMenuLabel>{tGlobal('Select Language')}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {LANGUAGES.map((language) => (
                  <DropdownMenuItem
                    key={language.code}
                    onClick={() => changeLanguage(language.code)}
                  >
                    <span className="mr-2 text-base">{language.flag}</span>
                    <span className="flex-1">{language.name}</span>
                    {locale === language.code && <Check className="h-4 w-4 text-primary" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>

          {/* Theme Toggle */}
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              <Sun className="dark:hidden" />
              <Moon className="hidden dark:block" />
              <span className="dark:hidden">{t('LightMode')}</span>
              <span className="hidden dark:inline">{t('DarkMode')}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>

          {/* Logout */}
          <SidebarMenuItem>
            <SidebarMenuButton tooltip={tGlobal('Log out')} onClick={handleLogout}>
              <LogOut />
              <span>{tGlobal('Log out')}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
