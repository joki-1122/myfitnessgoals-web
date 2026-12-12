'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { MessageSquareDashed } from 'lucide-react';
import { useChatContext } from '@/context/chat-context';
import { ChatListPanel } from './_components/chat-list-panel';
import { useProfile } from '@/context/profile-context';

export default function ChatPage() {
  const t = useTranslations('Chat');
  const { chats, loading } = useChatContext();
  const { accountType } = useProfile();
  const router = useRouter();

  // Client has exactly one chat — redirect to it automatically
  useEffect(() => {
    if (loading || accountType !== 'athlete') return;
    if (chats.length > 0) {
      router.replace(`/chat/${chats[0].id}`);
    }
  }, [chats, loading, accountType, router]);

  return (
    <>
      {/* Mobile: show the full chat list */}
      <ChatListPanel className="flex md:hidden w-full h-full flex-col" />

      {/* Desktop: show a "select a conversation" placeholder */}
      <div className="hidden md:flex flex-1 flex-col items-center justify-center gap-4 text-center px-8">
        <div className="h-16 w-16 rounded-2xl bg-primary/8 dark:bg-primary/12 flex items-center justify-center">
          <MessageSquareDashed className="h-8 w-8 text-primary/60" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">{t('select_conversation')}</p>
          <p className="text-xs text-muted-foreground">{t('select_conversation_hint')}</p>
        </div>
      </div>
    </>
  );
}
