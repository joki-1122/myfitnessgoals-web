import '../globals.css';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import AdminSessionProvider from './_components/admin-session-provider';
import React from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { AppDocumentBody, appMetadata } from '../app-shell';

export const metadata = appMetadata;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <AppDocumentBody>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <AdminSessionProvider session={session}>{children}</AdminSessionProvider>
        </NextIntlClientProvider>
      </AppDocumentBody>
    </html>
  );
}
