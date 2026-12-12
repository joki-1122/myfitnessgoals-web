'use client';

import { type ReactNode } from 'react';
import Link from 'next/link';
import { Calendar } from 'lucide-react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AdminSidebar } from './admin-sidebar';
import { AdminProvider } from './admin-context';
import { AppLogo } from '@/components/app-logo';
import { AppName } from '@/components/app-name';

export default function AdminLayoutClient({
  token,
  adminName,
  showJobsQa = false,
  children,
}: {
  token: string;
  adminName: string;
  showJobsQa?: boolean;
  children: ReactNode;
}) {
  const today = new Date();

  const getInitials = () => {
    const parts = adminName.trim().split(/\s+/);
    const first = parts[0]?.charAt(0) || '';
    const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';
    return `${first}${last}`.toUpperCase() || 'A';
  };

  return (
    <AdminProvider token={token} adminName={adminName}>
      <SidebarProvider>
        <AdminSidebar showJobsQa={showJobsQa} />
        <div className="relative w-full h-screen flex flex-col overflow-hidden bg-card">
          <header className="md:hidden sticky top-0 z-20 bg-card border-b border-border px-4 h-14 flex items-center gap-3 flex-shrink-0">
            <SidebarTrigger className="-ml-2" />
            <div className="flex items-center gap-2">
              <AppLogo width={24} height={24} />
              <span className="text-base font-normal text-foreground">
                <AppName />
              </span>
            </div>
          </header>

          {/* Persistent thin top bar (desktop only) */}
          <div className="hidden md:flex absolute top-0 left-0 right-0 z-30 h-14 items-center justify-between px-6 bg-dashboard pointer-events-none">
            <div className="flex items-center gap-3 pointer-events-auto">
              <SidebarTrigger
                className="h-7 w-7 rounded-full text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors duration-150"
                aria-label="Toggle sidebar"
              />
              <div className="flex items-center gap-2 text-[11px] tracking-wide uppercase text-muted-foreground/80">
                <Calendar className="w-3 h-3" />
                <span>
                  {today.toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
              </div>
            </div>

            <Link
              href="/admin"
              title={adminName}
              className="pointer-events-auto flex items-center gap-3 rounded-full px-1 py-1 pr-3 hover:bg-secondary/60 transition-colors duration-150"
            >
              <div className="relative">
                <div className="relative size-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-normal overflow-hidden">
                  {getInitials()}
                </div>
                <span className="absolute bottom-0 right-0 w-2 h-2 bg-success border-2 border-card rounded-full" />
              </div>
              <div className="hidden xl:flex flex-col leading-tight text-left">
                <span className="text-xs font-light text-foreground">{adminName}</span>
                <span className="text-[11px] text-muted-foreground">Admin</span>
              </div>
            </Link>
          </div>

          <main className="flex-1 overflow-y-auto bg-dashboard md:pt-14">{children}</main>
        </div>
      </SidebarProvider>
    </AdminProvider>
  );
}
