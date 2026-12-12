'use client';

import { ReactNode } from 'react';
import { EmailConfirmationBanner } from '@/components/email-confirmation-banner';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';
import { Calendar } from 'lucide-react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import ProtectedRoute from '@/components/app-protected-route';
import { AppLogo } from '@/components/app-logo';
import { AppName } from '@/components/app-name';
import { ProfileProvider, useProfile } from '@/context/profile-context';
import { ChatBubble } from '@/components/chat-bubble';
import { ChatContext } from '@/context/chat-context';
import { useChat } from '@/hooks/useChat';

interface RootLayoutProps {
  children: ReactNode;
}

export function MainLayoutClient({ children }: RootLayoutProps) {
  return (
    <ProtectedRoute>
      <ProfileProvider>
        <ProtectedLayoutContent>{children}</ProtectedLayoutContent>
      </ProfileProvider>
    </ProtectedRoute>
  );
}

function ProtectedLayoutContent({ children }: { children: ReactNode }) {
  const { firstName, lastName, profileImageUrl, accountType } = useProfile();
  const chatState = useChat();
  const t = useTranslations('Sidebar');
  const locale = useLocale();
  const today = new Date();

  const getInitials = () => {
    const first = firstName?.charAt(0) || '';
    const last = lastName?.charAt(0) || '';
    return `${first}${last}`.toUpperCase();
  };

  return (
    <ChatContext.Provider value={chatState}>
      <SidebarProvider>
        <AppSidebar />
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
                aria-label={t('CollapseSidebar')}
              />
              <div className="flex items-center gap-2 text-[11px] tracking-wide uppercase text-muted-foreground/80">
                <Calendar className="w-3 h-3" />
                <span>
                  {today.toLocaleDateString(locale, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
              </div>
            </div>

            <Link
              href="/settings"
              title={`${firstName ?? ''} ${lastName ?? ''}`.trim()}
              className="pointer-events-auto flex items-center gap-3 rounded-full px-1 py-1 pr-3 hover:bg-secondary/60 transition-colors duration-150"
            >
              <div className="relative">
                <div className="relative size-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-normal overflow-hidden">
                  {profileImageUrl ? (
                    <Image
                      src={profileImageUrl}
                      alt="Profile"
                      fill
                      sizes="32px"
                      className="object-cover"
                    />
                  ) : (
                    getInitials()
                  )}
                </div>
                <span className="absolute bottom-0 right-0 w-2 h-2 bg-success border-2 border-card rounded-full" />
              </div>
              <div className="hidden xl:flex flex-col leading-tight text-left">
                <span className="text-xs font-light text-foreground">
                  {firstName} {lastName}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {accountType === 'athlete' ? t('Athlete') : t('Trainer')}
                </span>
              </div>
            </Link>
          </div>

          <main className="flex-1 overflow-y-auto bg-dashboard md:pt-14">
            <EmailConfirmationBanner />
            {children}
          </main>
        </div>
      </SidebarProvider>
      <ChatBubble />
    </ChatContext.Provider>
  );
}
