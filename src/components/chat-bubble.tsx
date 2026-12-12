'use client';

import { useState, useCallback, useContext, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { MessageSquare, X, SquarePen, Maximize2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useProfile } from '@/context/profile-context';
import { ChatContext, useChatContext } from '@/context/chat-context';
import { ChatListPanel } from '@/app/(main)/chat/_components/chat-list-panel';
import { ChatWindow } from '@/app/(main)/chat/_components/chat-window';
import { ComposeDialog } from '@/app/(main)/chat/_components/compose-dialog';
import { getChatPartner, countUnread } from '@/lib/chat-utils';
import { cn } from '@/lib/utils';

function BubbleContent({ onClose }: { onClose: () => void }) {
  const t = useTranslations('Chat');
  const { accountType } = useProfile();
  const chatState = useChatContext();
  const router = useRouter();
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);

  const handleSelectChat = useCallback(
    (chatId: string) => {
      chatState.openChat(chatId);
      setActiveChatId(chatId);
    },
    [chatState],
  );

  const handleBack = useCallback(() => setActiveChatId(null), []);

  const handleChatCreated = useCallback(
    (chatId: string) => {
      handleSelectChat(chatId);
      setComposeOpen(false);
    },
    [handleSelectChat],
  );

  const handleOpenFull = () => {
    onClose();
    router.push(activeChatId ? `/chat/${activeChatId}` : '/chat');
  };

  const activeChat = chatState.chats.find((c) => c.id === activeChatId);
  const partnerName = activeChat ? getChatPartner(activeChat).name : null;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-1 px-3.5 py-2 border-b border-border/40 bg-card flex-shrink-0">
        <span className="text-sm font-semibold flex-1 truncate text-foreground">
          {partnerName ?? t('title')}
        </span>

        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-foreground"
          onClick={handleOpenFull}
          title={t('open_full')}
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </Button>

        {!activeChatId && accountType === 'trainer' && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            onClick={() => setComposeOpen(true)}
            title={t('new_message')}
          >
            <SquarePen className="h-3.5 w-3.5" />
          </Button>
        )}

        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-foreground"
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {activeChatId ? (
          <ChatWindow chatId={activeChatId} onBack={handleBack} />
        ) : (
          <ChatListPanel
            className="flex flex-col w-full h-full border-0"
            onSelect={handleSelectChat}
          />
        )}
      </div>

      <ComposeDialog
        open={composeOpen}
        onOpenChange={setComposeOpen}
        onChatCreated={handleChatCreated}
      />
    </div>
  );
}

export function ChatBubble() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [domReady, setDomReady] = useState(false);
  const chatCtx = useContext(ChatContext);

  useEffect(() => setDomReady(true), []);

  const unreadCount = chatCtx ? countUnread(chatCtx.chats) : 0;

  // On the routine builder, the exercise library has a paginator at the bottom-right.
  // Shift the FAB up so it doesn't sit on top of the "Next" page button.
  const isRoutineBuilderPage = !!(
    pathname &&
    (pathname === '/routines/create' || /\/routines\/[^/]+\/edit$/.test(pathname))
  );

  if (!domReady || pathname?.startsWith('/chat')) return null;

  const handleOpen = () => {
    setMounted(true);
    setOpen((v) => !v);
  };

  const fabBottom = isRoutineBuilderPage ? 'bottom-20' : 'bottom-6';
  const popupBottom = isRoutineBuilderPage ? 'bottom-[4.5rem]' : 'bottom-4';

  return createPortal(
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: 'spring', duration: 0.32, bounce: 0.1 }}
            className={cn(
              `absolute ${popupBottom} right-6 z-50`,
              'w-[360px] max-w-[calc(100vw-24px)]',
              'h-[520px] max-h-[calc(100vh-32px)]',
              'bg-card border border-border/60 rounded-2xl',
              'shadow-[0_4px_24px_rgba(19,33,46,0.12),0_1px_6px_rgba(19,33,46,0.06)]',
              'dark:shadow-[0_4px_24px_rgba(0,0,0,0.35),0_1px_6px_rgba(0,0,0,0.2)]',
              'flex flex-col overflow-hidden',
            )}
          >
            {mounted && <BubbleContent onClose={() => setOpen(false)} />}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!open && (
          <motion.button
            key="chat-fab"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={handleOpen}
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.93 }}
            className={cn(
              `absolute ${fabBottom} right-6 z-50`,
              'h-12 w-12 rounded-full',
              'bg-primary text-primary-foreground',
              'hover:bg-primary-hover',
              'shadow-[0_2px_12px_rgba(14,93,143,0.28),0_1px_3px_rgba(14,93,143,0.14)]',
              'hover:shadow-[0_4px_20px_rgba(14,93,143,0.36),0_1px_4px_rgba(14,93,143,0.18)]',
              'dark:shadow-[0_2px_12px_rgba(0,0,0,0.3),0_1px_3px_rgba(0,0,0,0.2)]',
              'dark:hover:shadow-[0_4px_20px_rgba(0,0,0,0.4),0_1px_4px_rgba(0,0,0,0.25)]',
              'flex items-center justify-center',
              'transition-all duration-200',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
            )}
            aria-label="Open chat"
          >
            <MessageSquare className="h-5 w-5" strokeWidth={2} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-5 rounded-full bg-destructive text-white text-[10px] font-bold flex items-center justify-center px-1.5 leading-none ring-2 ring-card">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </motion.button>
        )}
      </AnimatePresence>
    </>,
    document.body,
  );
}
