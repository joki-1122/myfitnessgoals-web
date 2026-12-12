'use client';

import { useState, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Search, MessageSquare, SquarePen, Loader2 } from 'lucide-react';
import { isToday, isYesterday, isThisWeek } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { useChatContext } from '@/context/chat-context';
import { ComposeDialog } from './compose-dialog';
import { ChatSubscriptionGate } from './subscription-gate';
import { assetsLabel } from './message-bubble';
import { getChatPartner } from '@/lib/chat-utils';

function formatChatTime(dateStr: string, locale: string, t: (k: string) => string): string {
  const date = new Date(dateStr);
  if (isToday(date)) return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  if (isYesterday(date)) return t('yesterday');
  if (isThisWeek(date, { weekStartsOn: 1 }))
    return date.toLocaleDateString(locale, { weekday: 'short' });
  return date.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}

interface ChatListPanelProps {
  className?: string;
  onSelect?: (chatId: string) => void;
}

export function ChatListPanel({ className, onSelect }: ChatListPanelProps) {
  const t = useTranslations('Chat');
  const locale = useLocale();
  const {
    chats,
    loading,
    openChat,
    hasMoreChats,
    loadingMoreChats,
    loadMoreChats,
    subscriptionRequired,
  } = useChatContext();
  const router = useRouter();
  const params = useParams();
  const activeChatId = params?.chatId as string | undefined;
  const [search, setSearch] = useState('');
  const [composeOpen, setComposeOpen] = useState(false);

  // Derive display rows once per data change instead of per render (the filter
  // re-runs on every search keystroke). Empty chats are hidden: createChat provisions
  // a chat server-side as soon as you open one, but a conversation should only appear
  // in the list once it has a message (it stays in state so the open window still
  // works, and reappears on first send).
  const rows = useMemo(
    () =>
      chats
        .filter((chat) => chat.last_message !== null)
        .map((chat) => ({
          chat,
          partner: getChatPartner(chat),
          lastMsg: chat.last_message,
          unread: chat.unread_count > 0,
        })),
    [chats],
  );

  const filtered = rows.filter((row) => {
    if (!search.trim()) return true;
    return row.partner.name.toLowerCase().includes(search.toLowerCase());
  });

  const handleSelect = (chatId: string) => {
    openChat(chatId);
    if (onSelect) {
      onSelect(chatId);
    } else {
      router.push(`/chat/${chatId}`);
    }
  };

  const handleChatCreated = (chatId: string) => {
    handleSelect(chatId);
  };

  // Infinite scroll: fetch the next page (keyset cursor) as the list nears the bottom.
  const handleListScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (!hasMoreChats || loadingMoreChats) return;
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 200) {
      loadMoreChats();
    }
  };

  return (
    <div className={cn('flex flex-col border-r border-border/60 bg-card', className)}>
      {/* Header */}
      <div className="px-4 pt-5 pb-3 border-b border-border/40 flex-shrink-0">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-base font-medium text-foreground">{t('title')}</h1>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            onClick={() => setComposeOpen(true)}
            title={t('new_message')}
          >
            <SquarePen className="h-4 w-4" />
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('search')}
            className="pl-8 h-8 text-sm bg-secondary/40 border-0 focus-visible:ring-1"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto" onScroll={handleListScroll}>
        {subscriptionRequired ? (
          <ChatSubscriptionGate />
        ) : loading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="h-11 w-11 rounded-full bg-muted flex-shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-24 bg-muted rounded" />
                  <div className="h-2.5 w-36 bg-muted/60 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center gap-3">
            <MessageSquare className="h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              {search ? t('no_results') : t('no_chats')}
            </p>
          </div>
        ) : (
          <div className="py-1">
            {filtered.map(({ chat, partner, lastMsg, unread }) => {
              const isActive = chat.id === activeChatId;

              return (
                <button
                  key={chat.id}
                  onClick={() => handleSelect(chat.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-3 text-left transition-colors duration-100',
                    isActive ? 'bg-primary/8 dark:bg-primary/12' : 'hover:bg-secondary/50',
                  )}
                >
                  <div className="relative flex-shrink-0">
                    <Avatar className="h-11 w-11">
                      {partner.image && <AvatarImage src={partner.image} alt={partner.name} />}
                      <AvatarFallback className="text-xs font-medium bg-primary/10 text-primary">
                        {partner.initials.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    {unread && (
                      <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-primary border-2 border-card" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'text-sm truncate',
                          unread ? 'font-semibold text-foreground' : 'font-normal text-foreground',
                        )}
                      >
                        {partner.name}
                      </span>
                      {lastMsg && (
                        <span className="text-[10px] text-muted-foreground flex-shrink-0">
                          {formatChatTime(lastMsg.created_at, locale, t)}
                        </span>
                      )}
                    </div>
                    <p
                      className={cn(
                        'text-xs truncate mt-0.5',
                        unread ? 'text-foreground/80 font-medium' : 'text-muted-foreground',
                      )}
                    >
                      {lastMsg
                        ? lastMsg.text || assetsLabel(lastMsg.message_assets, t)
                        : t('no_messages')}
                    </p>
                  </div>
                </button>
              );
            })}
            {loadingMoreChats && (
              <div className="flex items-center justify-center py-3 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            )}
          </div>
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
