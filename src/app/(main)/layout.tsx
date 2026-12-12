import '../globals.css';
import { ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { MainLayoutClient } from './main-layout-client';
import { AppDocumentBody, appMetadata } from '../app-shell';

interface RootLayoutProps {
  children: ReactNode;
}

export const metadata = {
  ...appMetadata,
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default async function Layout({ children }: RootLayoutProps) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <AppDocumentBody>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <MainLayoutClient>{children}</MainLayoutClient>
        </NextIntlClientProvider>
      </AppDocumentBody>
    </html>
  );
}
