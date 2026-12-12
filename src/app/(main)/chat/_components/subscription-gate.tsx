'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Shown in the chat list/window when GET /chat returns 402 — a trainer whose
// subscription has lapsed. Routes to the existing /billing page rather than
// forcing a redirect, so the rest of the app stays usable.
export function ChatSubscriptionGate() {
  const t = useTranslations('Chat');
  const router = useRouter();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <div className="h-12 w-12 rounded-2xl bg-primary/8 dark:bg-primary/12 flex items-center justify-center">
        <Lock className="h-6 w-6 text-primary/60" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">{t('subscription_required_title')}</p>
        <p className="text-xs text-muted-foreground">{t('subscription_required_desc')}</p>
      </div>
      <Button size="sm" className="mt-1" onClick={() => router.push('/billing')}>
        {t('go_to_billing')}
      </Button>
    </div>
  );
}
