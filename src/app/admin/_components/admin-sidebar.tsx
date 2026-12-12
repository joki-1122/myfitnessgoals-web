'use client';

import {
  Users,
  User,
  Dumbbell,
  Tag,
  Handshake,
  History,
  Activity,
  Receipt,
  AlertCircle,
  Trash2,
  Webhook,
  Zap,
  LayoutDashboard,
  LogOut,
  Moon,
  Sun,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { signOut } from 'next-auth/react';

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
import { AppLogo } from '@/components/app-logo';
import { AppName } from '@/components/app-name';

const mainItems = [{ title: 'Dashboard', url: '/admin', icon: LayoutDashboard }];

const managementItems = [
  { title: 'Clients', url: '/admin/clients', icon: User },
  { title: 'Affiliates', url: '/admin/affiliates', icon: Handshake },
  { title: 'Exercise Templates', url: '/admin/exercises', icon: Dumbbell },
  { title: 'Trainer Tags', url: '/admin/trainer-tags', icon: Tag },
];

const financeItems = [
  { title: 'Billing & Invoices', url: '/admin/billing', icon: Receipt },
  { title: 'Failed Payments', url: '/admin/failed-payments', icon: AlertCircle },
  { title: 'Payment Activity', url: '/admin/webhooks', icon: Webhook },
];

const baseSystemItems = [
  { title: 'Activity Tracing', url: '/admin/activity', icon: Activity },
  { title: 'Deletions', url: '/admin/deletions', icon: Trash2 },
  { title: 'Action History', url: '/admin/actions', icon: History },
];

// Jobs / QA triggers real backend jobs against live data; dev/preview only.
const jobsQaItem = { title: 'Jobs / QA', url: '/admin/jobs', icon: Zap };

export function AdminSidebar({ showJobsQa = false }: { showJobsQa?: boolean }) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();

  const systemItems = showJobsQa
    ? [baseSystemItems[0], jobsQaItem, ...baseSystemItems.slice(1)]
    : baseSystemItems;

  const isActive = (url: string) => {
    if (url === '/admin') return pathname === '/admin';
    return pathname.startsWith(url);
  };

  const renderItems = (items: typeof mainItems) =>
    items.map((item) => (
      <SidebarMenuItem key={item.title}>
        <SidebarMenuButton asChild isActive={isActive(item.url)} tooltip={item.title}>
          <Link href={item.url}>
            <item.icon />
            <span>{item.title}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    ));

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
              <Link href="/admin">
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
            Overview
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(mainItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-normal text-muted-foreground/70">
            Management
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(managementItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-normal text-muted-foreground/70">
            Finance
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(financeItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-normal text-muted-foreground/70">
            System
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(systemItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border/40">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              <Sun className="dark:hidden" />
              <Moon className="hidden dark:block" />
              <span className="dark:hidden">Light mode</span>
              <span className="hidden dark:inline">Dark mode</span>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Sign out"
              onClick={() => signOut({ callbackUrl: '/admin/login' })}
            >
              <LogOut />
              <span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
