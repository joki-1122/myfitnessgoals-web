'use client';

import { useEffect, useLayoutEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { format, isToday, isYesterday, isSameDay } from 'date-fns';
import { datePattern } from '@/lib/date-utils';
import { hr } from 'date-fns/locale';
import { ArrowLeft, ChevronDown, Loader2, WifiOff } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/errorHandler';
import { useChatContext } from '@/context/chat-context';
import { MessageBubble, replyPreviewText, toMessageReply } from './message-bubble';
import { MessageInput } from './message-input';
import { ChatSubscriptionGate } from './subscription-gate';
import { useProfile } from '@/context/profile-context';
import { getChatPartner } from '@/lib/chat-utils';
import type { Message } from '@/models/chat';

function formatDateSeparator(date: Date, locale: string, t: (k: string) => string) {
  if (isToday(date)) return t('today');
  if (isYesterday(date)) return t('yesterday');
  return format(date, datePattern('longDayMonthYear', locale), {
    locale: locale === 'hr' ? hr : undefined,
  });
}

interface MessageGrouped {
  type: 'separator';
  date: Date;
  key: string;
}

interface MessageItem {
  type: 'message';
  message: Message;
  isOwn: boolean;
  showTime: boolean;
}

type ListItem = MessageGrouped | MessageItem;

function buildMessageList(messages: Message[], currentUserId: string | null): ListItem[] {
  // Deduplicate by id — SSE and the initial load can race and add the same message twice
  const seenIds = new Set<string>();
  const unique = messages
    .filter((m) => {
      if (seenIds.has(m.id)) return false;
      seenIds.add(m.id);
      return true;
    })
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  // Propagate seen backwards: if a later own message is seen, all prior own messages are too
  let anyOwnSeen = false;
  for (let i = unique.length - 1; i >= 0; i--) {
    const m = unique[i];
    if (m.sender_id === currentUserId) {
      if (m.seen) anyOwnSeen = true;
      else if (anyOwnSeen && !m.status) unique[i] = { ...m, seen: true };
    }
  }

  const items: ListItem[] = [];
  let prevDate: Date | null = null;
  let prevSenderId: string | null = null;

  for (let i = 0; i < unique.length; i++) {
    const msg = unique[i];
    const msgDate = new Date(msg.created_at);
    const isOwn = msg.sender_id === currentUserId;

    if (!prevDate || !isSameDay(prevDate, msgDate)) {
      items.push({ type: 'separator', date: msgDate, key: `sep-${msg.id}` });
      prevDate = msgDate;
      prevSenderId = null;
    }

    const nextMsg = unique[i + 1];
    const isLast =
      !nextMsg ||
      nextMsg.sender_id !== msg.sender_id ||
      !isSameDay(new Date(nextMsg.created_at), msgDate);

    items.push({
      type: 'message',
      message: msg,
      isOwn,
      showTime: isLast || prevSenderId !== msg.sender_id,
    });

    prevSenderId = msg.sender_id;
  }

  return items;
}

interface ChatWindowProps {
  chatId: string;
  onBack?: () => void;
  /** Pre-filled message text (see MessageInput.initialText). */
  draft?: string;
}

export function ChatWindow({ chatId, onBack, draft }: ChatWindowProps) {
  const t = useTranslations('Chat');
  const locale = useLocale();
  const {
    chats,
    loading,
    currentUserId,
    connectionStatus,
    openChat,
    send,
    loadOlder,
    loadMessages,
    addOptimisticMessage,
    replaceOptimisticId,
    setMessageStatus,
    removeMessage,
    deleteMessage,
    resync,
    subscriptionRequired,
  } = useChatContext();
  // Message waiting for delete confirmation (#186)
  const [messageToDelete, setMessageToDelete] = useState<Message | null>(null);
  // Message being replied to (#307)
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  // Upload percent per sending message, while its files go to storage (#325)
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const progressFor = useCallback(
    (messageId: string) => (percent: number) =>
      setUploadProgress((prev) => ({ ...prev, [messageId]: percent })),
    [],
  );
  const clearProgress = useCallback((messageId: string) => {
    setUploadProgress((prev) => {
      if (!(messageId in prev)) return prev;
      const next = { ...prev };
      delete next[messageId];
      return next;
    });
  }, []);
  const { accountType } = useProfile();
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const loadingOlderRef = useRef(false);
  const hasOlderRef = useRef(true);
  const isAtBottomRef = useRef(true);
  // Scroll height captured right before older messages are prepended, so the
  // position can be restored synchronously (pre-paint) once they render
  const scrollCorrectionRef = useRef<{ height: number } | null>(null);
  // True while a smooth scroll-to-bottom is in flight. The intent overrides the
  // reading-position anchor: without it, an older-page prepend mid-animation would
  // cancel the smooth scroll and pin the user back where they were.
  const scrollingToBottomRef = useRef(false);
  // A chat just created elsewhere (e.g. started from a trainer card) isn't in the
  // initial snapshot — track which chatId we've already tried to backfill via resync.
  const resyncAttemptedRef = useRef<string | null>(null);

  const chat = chats.find((c) => c.id === chatId) ?? null;
  const partner = chat ? getChatPartner(chat) : null;
  const chatMessages = chat?.messages;
  // Dedup + sort + seen-propagation is O(n log n) — only recompute when the
  // messages array itself changes, not on every render of the window
  const items = useMemo(
    () => (chatMessages ? buildMessageList(chatMessages, currentUserId) : []),
    [chatMessages, currentUserId],
  );

  const scrollToBottom = useCallback((smooth = false) => {
    const el = scrollRef.current;
    if (!el) return;
    if (smooth) {
      scrollingToBottomRef.current = true;
      // An in-flight older-page load must not anchor us mid-travel
      scrollCorrectionRef.current = null;
    }
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  // Reset per-chat state when switching chats
  useEffect(() => {
    hasOlderRef.current = true;
    loadingOlderRef.current = false;
    scrollCorrectionRef.current = null;
    scrollingToBottomRef.current = false;
    setLoadingOlder(false);
  }, [chatId]);

  // Lazily fetch the conversation's message history the first time it's opened — the
  // chat list only carries a last-message preview, so the full thread is loaded here.
  // loadMessages is guarded per chatId, so this is a no-op once history is cached.
  const chatExists = !!chat;
  useEffect(() => {
    if (chatExists) loadMessages(chatId).catch(console.error);
  }, [chatId, chatExists, loadMessages]);

  // Backfill a chat that's missing from the snapshot (freshly created → not in
  // the chat list yet). resync() refetches and merges; without it the window would be
  // stuck on "loading" forever. Guarded per chatId so a genuinely-missing chat
  // doesn't loop.
  useEffect(() => {
    if (chat || loading) return;
    if (resyncAttemptedRef.current === chatId) return;
    resyncAttemptedRef.current = chatId;
    resync().catch(console.error);
  }, [chat, loading, chatId, resync]);

  // Restore the scroll position after older messages are prepended — useLayoutEffect
  // runs after the DOM is updated but BEFORE the browser paints, so the viewport
  // never visibly jumps (an effect/rAF would let a mispositioned frame flash first).
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // Messages landed while travelling to the bottom: the smooth scroll's original
    // target is stale (scrollHeight grew) — re-assert the real bottom instead of anchoring
    if (scrollingToBottomRef.current) {
      scrollCorrectionRef.current = null;
      el.scrollTop = el.scrollHeight;
      return;
    }
    const pending = scrollCorrectionRef.current;
    if (!pending) return;
    scrollCorrectionRef.current = null;
    // Offset the LIVE position by the height delta — the user may have kept
    // scrolling while the fetch was in flight, so the captured top would be stale
    el.scrollTop += el.scrollHeight - pending.height;
  }, [chat?.messages.length]);

  // Auto-mark seen when new messages arrive while the chat is open — but only when
  // the window actually has focus, otherwise the sender gets a false ✓✓ for a
  // message viewed in a background tab. When focus returns, mark then.
  const hasUnseen = !!chat?.messages.some((m) => !m.seen && m.sender_id !== currentUserId);
  useEffect(() => {
    if (!hasUnseen || !currentUserId) return;

    if (typeof document !== 'undefined' && document.hasFocus()) {
      openChat(chatId);
      return;
    }
    const onFocus = () => openChat(chatId);
    window.addEventListener('focus', onFocus);
    // Cleanup on chatId change removes the old listener, so a focus after switching
    // chats can never mark the previous chat seen with a stale closure
    return () => window.removeEventListener('focus', onFocus);
  }, [hasUnseen, chatId, currentUserId, openChat]);

  // Scroll to bottom on new messages if already at bottom
  useEffect(() => {
    if (isAtBottomRef.current) {
      scrollToBottom();
    }
  }, [chat?.messages.length, scrollToBottom]);

  // Initial scroll to bottom — double rAF ensures layout is fully settled
  useEffect(() => {
    let id1: number, id2: number;
    id1 = requestAnimationFrame(() => {
      id2 = requestAnimationFrame(() => scrollToBottom());
    });
    return () => {
      cancelAnimationFrame(id1);
      cancelAnimationFrame(id2);
    };
  }, [chatId, scrollToBottom]);

  const handleScroll = useCallback(async () => {
    const el = scrollRef.current;
    if (!el) return;

    const { scrollTop, scrollHeight, clientHeight } = el;
    const distFromBottom = scrollHeight - scrollTop - clientHeight;
    isAtBottomRef.current = distFromBottom < 80;
    setShowScrollBtn(distFromBottom > 200);

    // While travelling to the bottom, don't trigger older-page loads — passing the
    // top zone mid-animation would prepend pages and fight the scroll. Clear the
    // intent once we arrive.
    if (scrollingToBottomRef.current) {
      if (distFromBottom < 8) scrollingToBottomRef.current = false;
      return;
    }

    // Prefetch older messages well before the top is reached, so the load usually
    // completes invisibly while the user is still scrolling through loaded history
    if (scrollTop < 400 && !loadingOlderRef.current && hasOlderRef.current) {
      loadingOlderRef.current = true;
      setLoadingOlder(true);
      scrollCorrectionRef.current = { height: scrollHeight };
      try {
        const count = await loadOlder(chatId);
        if (count === 0) {
          hasOlderRef.current = false;
          scrollCorrectionRef.current = null;
        }
      } catch {
        scrollCorrectionRef.current = null;
      } finally {
        loadingOlderRef.current = false;
        setLoadingOlder(false);
      }
    }
  }, [chatId, loadOlder]);

  const handleSend = useCallback(
    async (text: string, files?: File[]) => {
      if (!chat || !partner) return;

      const replyTo = replyingTo;
      const optimisticId = `opt-${Date.now()}`;
      const optimistic: Message = {
        id: optimisticId,
        chat_id: chatId,
        sender_id: currentUserId ?? '',
        text,
        seen: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        deleted_at: null,
        status: 'sending',
        pendingFiles: files,
        message_assets: (files ?? []).map((f, i) => ({
          id: `opt-asset-${i}`,
          message_id: optimisticId,
          url: URL.createObjectURL(f),
          mime_type: f.type,
          created_at: new Date().toISOString(),
        })),
        reply_to_message_id: replyTo?.id ?? null,
        reply_to: replyTo ? toMessageReply(replyTo) : null,
      };
      addOptimisticMessage(optimistic);
      setReplyingTo(null);
      isAtBottomRef.current = true;

      try {
        const realId = await send(
          chatId,
          partner.id,
          text,
          files,
          replyTo?.id,
          files?.length ? progressFor(optimisticId) : undefined,
        );
        replaceOptimisticId(optimisticId, realId);
      } catch {
        // Mark failed so the user sees it didn't go through and can retry manually.
        // No auto-retry: the API has no idempotency key, so a timed-out-but-succeeded
        // send retried automatically would duplicate the message.
        setMessageStatus(chatId, optimisticId, 'failed');
      } finally {
        clearProgress(optimisticId);
      }
    },
    [
      chat,
      partner,
      chatId,
      currentUserId,
      replyingTo,
      addOptimisticMessage,
      send,
      replaceOptimisticId,
      setMessageStatus,
      progressFor,
      clearProgress,
    ],
  );

  const handleRetry = useCallback(
    async (message: Message) => {
      if (!partner) return;
      setMessageStatus(chatId, message.id, 'sending');
      try {
        const realId = await send(
          chatId,
          partner.id,
          message.text,
          message.pendingFiles,
          message.reply_to_message_id ?? undefined,
          message.pendingFiles?.length ? progressFor(message.id) : undefined,
        );
        replaceOptimisticId(message.id, realId);
      } catch {
        setMessageStatus(chatId, message.id, 'failed');
      } finally {
        clearProgress(message.id);
      }
    },
    [partner, chatId, send, replaceOptimisticId, setMessageStatus, progressFor, clearProgress],
  );

  const handleDiscard = useCallback(
    (message: Message) => {
      for (const asset of message.message_assets) {
        if (asset.url.startsWith('blob:')) URL.revokeObjectURL(asset.url);
      }
      removeMessage(chatId, message.id);
    },
    [chatId, removeMessage],
  );

  // Name above a quoted message: "You" for my own, otherwise the other person
  const senderName = useCallback(
    (senderId: string) => (senderId === currentUserId ? t('you') : (partner?.name ?? '')),
    [currentUserId, partner?.name, t],
  );

  // Clicking a quote scrolls to the original if it's loaded, with a short highlight
  const jumpToMessage = useCallback((messageId: string) => {
    const el = document.getElementById(`msg-${messageId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('bg-primary/10');
    setTimeout(() => el.classList.remove('bg-primary/10'), 1500);
  }, []);

  // A reply never carries over to another conversation
  useEffect(() => {
    setReplyingTo(null);
  }, [chatId]);

  const confirmDelete = async () => {
    const message = messageToDelete;
    setMessageToDelete(null);
    if (!message) return;
    try {
      await deleteMessage(chatId, message.id);
    } catch (error) {
      toast.error(getErrorMessage(error, t('delete_failed')));
    }
  };

  if (!chat) {
    if (subscriptionRequired) return <ChatSubscriptionGate />;
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
        {t('loading')}
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-background/50">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border/40 bg-card flex-shrink-0">
        <Button
          variant="ghost"
          size="icon"
          className={cn('h-8 w-8 text-muted-foreground', !onBack && 'md:hidden')}
          onClick={() => (onBack ? onBack() : router.push('/chat'))}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>

        <Avatar className="h-9 w-9">
          {partner?.image && <AvatarImage src={partner.image} alt={partner.name} />}
          <AvatarFallback className="text-xs font-medium bg-primary/10 text-primary">
            {partner?.initials.toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div>
          <p className="text-sm font-medium leading-tight">{partner?.name}</p>
          <p className="text-[11px] text-muted-foreground">
            {accountType === 'trainer' ? t('client') : t('trainer')}
          </p>
        </div>
      </div>

      {/* Connection status banner */}
      {connectionStatus !== 'connected' && (
        <div
          className={cn(
            'flex items-center justify-center gap-1.5 px-4 py-1.5 text-[11px] flex-shrink-0',
            connectionStatus === 'offline'
              ? 'bg-destructive/10 text-destructive'
              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
          )}
        >
          <WifiOff className="h-3 w-3" />
          {connectionStatus === 'offline' ? t('offline') : t('reconnecting')}
        </div>
      )}

      {/* Messages */}
      <div className="relative flex-1 min-h-0">
        {/* Floating loader — overlaid, so prepending older messages never shifts layout.
            overflow-anchor is disabled because we restore the position manually and
            the browser's native scroll anchoring would fight the correction. */}
        {loadingOlder && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-full bg-card border border-border/60 shadow-sm px-3 py-1 text-[11px] text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            {t('loading')}
          </div>
        )}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          // Manual wheel/touch input takes over from an in-flight scroll-to-bottom
          onWheel={() => (scrollingToBottomRef.current = false)}
          onTouchMove={() => (scrollingToBottomRef.current = false)}
          className="h-full overflow-y-auto px-4 py-4 space-y-1 [overflow-anchor:none]"
        >
          {items.map((item) => {
            if (item.type === 'separator') {
              return (
                <div key={item.key} className="flex items-center gap-3 py-3">
                  <div className="flex-1 h-px bg-border/40" />
                  <span className="text-[11px] text-muted-foreground">
                    {formatDateSeparator(item.date, locale, t)}
                  </span>
                  <div className="flex-1 h-px bg-border/40" />
                </div>
              );
            }

            return (
              <div
                key={item.message.id}
                id={`msg-${item.message.id}`}
                className={cn(
                  'flex w-full rounded-lg transition-colors duration-700',
                  item.isOwn ? 'justify-end' : 'justify-start',
                )}
              >
                <MessageBubble
                  message={item.message}
                  isOwn={item.isOwn}
                  showTime={item.showTime}
                  onRetry={handleRetry}
                  onDiscard={handleDiscard}
                  onDelete={setMessageToDelete}
                  onReply={setReplyingTo}
                  senderName={senderName}
                  onQuoteClick={jumpToMessage}
                  uploadProgress={uploadProgress[item.message.id]}
                />
              </div>
            );
          })}

          {items.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center gap-2">
              <p className="text-sm text-muted-foreground">{t('start_conversation')}</p>
            </div>
          )}
        </div>

        {/* Scroll to bottom button — elevated card circle so it reads as a control,
            not another message bubble (bg-primary camouflaged against own messages) */}
        {showScrollBtn && (
          <button
            onClick={() => scrollToBottom(true)}
            aria-label={t('scroll_to_bottom')}
            className={cn(
              'absolute bottom-4 right-4 h-9 w-9 rounded-full',
              'bg-card text-primary border border-border/60',
              'shadow-[0_2px_12px_rgba(0,0,0,0.18)] dark:shadow-[0_2px_12px_rgba(0,0,0,0.45)]',
              'flex items-center justify-center',
              'hover:bg-secondary transition-colors',
            )}
          >
            <ChevronDown className="h-5 w-5" strokeWidth={2.5} />
          </button>
        )}
      </div>

      {/* Input — keyed by chat so a half-typed draft never leaks into another conversation */}
      <MessageInput
        key={chatId}
        initialText={draft}
        onSend={handleSend}
        replyTo={
          replyingTo
            ? {
                author: senderName(replyingTo.sender_id),
                text: replyPreviewText(toMessageReply(replyingTo), t),
              }
            : null
        }
        onCancelReply={() => setReplyingTo(null)}
      />

      <AlertDialog
        open={!!messageToDelete}
        onOpenChange={(open) => !open && setMessageToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('delete_confirm_title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('delete_confirm_description')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t('delete_confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
