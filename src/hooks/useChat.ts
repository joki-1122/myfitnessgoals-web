'use client';

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useLocale } from 'next-intl';
import {
  getChats,
  sendMessage,
  uploadAttachments,
  markChatSeen,
  getOlderMessages,
  subscribeToMessages,
  deleteChatMessage,
} from '@/lib/services';
import type { Chat, ChatListItem, ChatListPage, Message, MessageSendStatus } from '@/models/chat';

export type ChatConnectionStatus = 'connected' | 'reconnecting' | 'offline';

// Conversations per page from GET /chat — fetched on mount and on list scroll
const CHAT_PAGE_SIZE = 30;

// Normalize the GET /chat response to the paginated envelope. Tolerates the legacy
// bare-array shape (server pre-pagination) so the FE works across the rollout.
function toChatPage(data: ChatListItem[] | ChatListPage | null | undefined): ChatListPage {
  if (Array.isArray(data)) return { items: data, next_cursor: null, has_more: false };
  return {
    items: data?.items ?? [],
    next_cursor: data?.next_cursor ?? null,
    has_more: data?.has_more ?? false,
  };
}

// Convert a GET /chat row into the working chat shape. `messages` is seeded with the
// last-message preview so the window shows something instantly; the full history is
// loaded lazily (loadMessages) the first time the conversation is opened.
function toChat(item: ChatListItem): Chat {
  return {
    id: item.id,
    client_id: item.client_id,
    trainer_id: item.trainer_id,
    created_at: item.created_at,
    updated_at: item.updated_at,
    participant: item.participant,
    last_message: item.last_message,
    unread_count: item.unread_count,
    messages: item.last_message ? [item.last_message] : [],
    messagesLoaded: false,
  };
}

// Merge a fresh server snapshot into local state after an SSE reconnect. Server
// metadata (participant, unread_count, last_message) is authoritative, but locally
// loaded message history (older pages, optimistic sends) is preserved, and the
// server's last_message is folded in if we don't already have it (gap-fill).
function mergeChats(local: Chat[], server: Chat[]): Chat[] {
  const localById = new Map(local.map((c) => [c.id, c]));
  const merged = server.map((srv) => {
    const loc = localById.get(srv.id);
    if (!loc) return srv;
    let messages = loc.messages;
    if (srv.last_message && !messages.some((m) => m.id === srv.last_message!.id)) {
      messages = [...messages, srv.last_message];
    }
    return { ...srv, messages, messagesLoaded: loc.messagesLoaded };
  });
  // Keep local chats missing from the snapshot (e.g. just created, not yet indexed)
  const serverIds = new Set(server.map((c) => c.id));
  for (const c of local) {
    if (!serverIds.has(c.id)) merged.push(c);
  }
  return merged;
}

// Turn a deleted message into a "message deleted" placeholder (#186): no text or
// attachments. The list preview falls back to the newest message that isn't
// deleted (same as the server) and the unread badge drops it.
function withDeletedMessage(
  chat: Chat,
  messageId: string,
  deletedAt: string,
  myId: string | null,
): Chat {
  const target =
    chat.messages.find((m) => m.id === messageId) ??
    (chat.last_message?.id === messageId ? chat.last_message : undefined);
  if (!target || target.deleted_at) return chat;
  const placeholder: Message = {
    ...target,
    text: '',
    message_assets: [],
    deleted_at: deletedAt,
    status: undefined,
  };
  const messages = chat.messages.map((m) => (m.id === messageId ? placeholder : m));
  let lastMessage = chat.last_message;
  if (lastMessage?.id === messageId) {
    lastMessage = messages
      .filter((m) => !m.deleted_at)
      .reduce<Message | null>(
        (newest, m) =>
          !newest || new Date(m.created_at) > new Date(newest.created_at) ? m : newest,
        null,
      );
  }
  const wasUnread = !target.seen && !!myId && target.sender_id !== myId;
  return {
    ...chat,
    messages,
    last_message: lastMessage,
    unread_count: wasUnread ? Math.max(0, chat.unread_count - 1) : chat.unread_count,
  };
}

// Put the original message back after a failed delete.
function withRestoredMessage(chat: Chat, message: Message): Chat {
  const messages = chat.messages.some((m) => m.id === message.id)
    ? chat.messages.map((m) => (m.id === message.id ? message : m))
    : [...chat.messages, message].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      );
  const isNewest =
    !chat.last_message || new Date(message.created_at) >= new Date(chat.last_message.created_at);
  return { ...chat, messages, last_message: isNewest ? message : chat.last_message };
}

export function useChat() {
  const locale = useLocale();
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ChatConnectionStatus>('connected');
  const [hasMoreChats, setHasMoreChats] = useState(false);
  const [loadingMoreChats, setLoadingMoreChats] = useState(false);
  // GET /chat returns 402 for a trainer without an active subscription (clients are
  // never blocked) — surface a billing gate instead of a silently empty list.
  const [subscriptionRequired, setSubscriptionRequired] = useState(false);
  const unsubRef = useRef<(() => void) | null>(null);
  const currentUserIdRef = useRef<string | null>(null);
  const loadingMessagesRef = useRef<Set<string>>(new Set());
  const nextCursorRef = useRef<string | null>(null);
  const loadingMoreRef = useRef(false);
  const localeRef = useRef(locale);
  localeRef.current = locale;

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const id = localStorage.getItem('user_id');
      setCurrentUserId(id);
      currentUserIdRef.current = id;
    }
  }, []);

  useEffect(() => {
    getChats(locale, CHAT_PAGE_SIZE)
      .then((res) => {
        const page = toChatPage(res.data);
        setChats(page.items.map(toChat));
        nextCursorRef.current = page.next_cursor;
        setHasMoreChats(page.has_more);
        setSubscriptionRequired(false);
      })
      .catch((err) => {
        if (err?.response?.status === 402) setSubscriptionRequired(true);
        else console.error(err);
      })
      .finally(() => setLoading(false));
  }, [locale]);

  // Fetch the next page of conversations (keyset by activity) when the list is scrolled
  // near the bottom. Appends, de-duped by id so a chat bumped up by SSE isn't doubled.
  const loadMoreChats = useCallback(async () => {
    if (loadingMoreRef.current || !nextCursorRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMoreChats(true);
    try {
      const res = await getChats(localeRef.current, CHAT_PAGE_SIZE, nextCursorRef.current);
      const page = toChatPage(res.data);
      setChats((prev) => {
        const existing = new Set(prev.map((c) => c.id));
        const fresh = page.items.map(toChat).filter((c) => !existing.has(c.id));
        return [...prev, ...fresh];
      });
      nextCursorRef.current = page.next_cursor;
      setHasMoreChats(page.has_more);
    } catch (e) {
      // 400 (invalid_cursor): this cursor is unusable — stop paging rather than
      // re-firing the same bad cursor on every scroll (a reload/resync re-seeds it).
      const status = (e as { response?: { status?: number } })?.response?.status;
      if (status === 400) {
        nextCursorRef.current = null;
        setHasMoreChats(false);
      }
      console.error(e);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMoreChats(false);
    }
  }, []);

  // Gap-fill after a reconnect: the SSE stream has no replay, so anything sent while
  // disconnected only exists server-side. Also picks up chats created in the meantime.
  // Refetches the newest page and merges it (cursor/has_more for deeper pages are left
  // intact so already-loaded history isn't re-paged). Goes through axios, so an expired
  // token gets refreshed before the next SSE attempt.
  const resync = useCallback(async () => {
    const res = await getChats(localeRef.current, CHAT_PAGE_SIZE);
    setChats((prev) => mergeChats(prev, toChatPage(res.data).items.map(toChat)));
  }, []);

  // Lazy initial history load when a conversation window opens. The list endpoint only
  // carries last_message, so fetch the most recent page on demand and merge it in.
  // Guarded per chatId so it runs once (kept marked on success to cache history;
  // un-marked on failure so the next open retries).
  const loadMessages = useCallback(async (chatId: string) => {
    if (loadingMessagesRef.current.has(chatId)) return;
    loadingMessagesRef.current.add(chatId);
    try {
      const res = await getOlderMessages(localeRef.current, chatId, Date.now());
      setChats((prev) =>
        prev.map((c) => {
          if (c.id !== chatId) return c;
          const seen = new Set(c.messages.map((m) => m.id));
          const fresh = res.data.filter((m) => !seen.has(m.id));
          // The server's copy beats the list-preview seed (it can be missing details,
          // e.g. the quote of a reply, #307). Local sends in progress are kept.
          const fromServer = new Map(res.data.map((m) => [m.id, m]));
          const existing = c.messages.map((m) => {
            const server = fromServer.get(m.id);
            return server && !m.status ? { ...server, seen: m.seen || server.seen } : m;
          });
          return { ...c, messages: [...fresh, ...existing], messagesLoaded: true };
        }),
      );
    } catch (e) {
      console.error(e);
      loadingMessagesRef.current.delete(chatId);
    }
  }, []);

  useEffect(() => {
    const applyDeletion = (msg: Message) => {
      const myId = currentUserIdRef.current;
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === msg.chat_id
            ? withDeletedMessage(chat, msg.id, msg.deleted_at ?? new Date().toISOString(), myId)
            : chat,
        ),
      );
    };

    unsubRef.current = subscribeToMessages({
      onDeleted: applyDeletion,
      onMessage: (incomingMsg) => {
        // Deletions also arrive as a message with deleted_at set
        if (incomingMsg.deleted_at) {
          applyDeletion(incomingMsg);
          return;
        }
        const myId = currentUserIdRef.current;
        setChats((prev) => {
          const idx = prev.findIndex((c) => c.id === incomingMsg.chat_id);
          if (idx === -1) return prev;
          const chat = prev[idx];
          const existingIdx = chat.messages.findIndex((m) => m.id === incomingMsg.id);

          if (existingIdx !== -1) {
            // Edit / delete / seen update for a message we already have — patch in
            // place, no reordering (an edit doesn't change activity order).
            const existing = chat.messages[existingIdx];
            // Never downgrade seen from true→false (race: seen event may arrive before message echo)
            const merged = { ...incomingMsg, seen: existing.seen || incomingMsg.seen };
            if (
              existing.seen === merged.seen &&
              existing.text === merged.text &&
              existing.deleted_at === merged.deleted_at
            )
              return prev;
            const messages = [...chat.messages];
            messages[existingIdx] = merged;
            const copy = [...prev];
            copy[idx] = { ...chat, messages };
            return copy;
          }

          // A genuinely new message: append, refresh the list preview, and bump the
          // unread badge for messages addressed to me (openChat clears it on view).
          const isIncoming = !!myId && incomingMsg.sender_id !== myId;
          const isNewer =
            !chat.last_message ||
            new Date(incomingMsg.created_at) >= new Date(chat.last_message.created_at);
          const updated = {
            ...chat,
            messages: [...chat.messages, incomingMsg],
            last_message: isNewer ? incomingMsg : chat.last_message,
            unread_count: isIncoming ? chat.unread_count + 1 : chat.unread_count,
          };
          // Re-sort by activity: a new newest-message bumps the chat to the top of the
          // list, matching the server's most-recent-activity-first ordering.
          if (isNewer) return [updated, ...prev.slice(0, idx), ...prev.slice(idx + 1)];
          const copy = [...prev];
          copy[idx] = updated;
          return copy;
        });
      },
      onSeen: (chatId) => {
        const myId = currentUserIdRef.current;
        setChats((prev) =>
          prev.map((chat) => {
            if (chat.id !== chatId) return chat;
            return {
              ...chat,
              messages: chat.messages.map((m) => {
                if (m.seen) return m;
                if (myId && m.sender_id !== myId) return m;
                return { ...m, seen: true };
              }),
            };
          }),
        );
      },
      onOpen: (isReconnect) => {
        setConnectionStatus('connected');
        if (isReconnect) resync().catch(console.error);
      },
      onDown: () => {
        setConnectionStatus(
          typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting',
        );
      },
    });

    return () => unsubRef.current?.();
  }, [resync]);

  // Browser-level connectivity signal — more immediate than waiting for SSE failures
  useEffect(() => {
    const onOnline = () => setConnectionStatus((s) => (s === 'offline' ? 'reconnecting' : s));
    const onOffline = () => setConnectionStatus('offline');
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const openChat = useCallback(
    (chatId: string) => {
      markChatSeen(locale, chatId).catch(console.error);
      // Locally clear the unread badge and mark received messages seen so the UI
      // updates immediately, without waiting for the server round-trip.
      setChats((prev) =>
        prev.map((chat) => {
          if (chat.id !== chatId) return chat;
          const hasUnseen = chat.messages.some((m) => !m.seen && m.sender_id !== currentUserId);
          if (chat.unread_count === 0 && !hasUnseen) return chat;
          return {
            ...chat,
            unread_count: 0,
            messages: hasUnseen
              ? chat.messages.map((m) => (m.sender_id !== currentUserId ? { ...m, seen: true } : m))
              : chat.messages,
          };
        }),
      );
    },
    [locale, currentUserId],
  );

  const send = useCallback(
    async (
      chatId: string,
      receiverId: string,
      text: string,
      files?: File[],
      replyToId?: string,
      onUploadProgress?: (percent: number) => void,
    ): Promise<string> => {
      // Files go straight to storage first, then the message refers to them (#325)
      const keys =
        files && files.length > 0
          ? await uploadAttachments(locale, chatId, files, onUploadProgress)
          : undefined;
      const res = await sendMessage(locale, chatId, receiverId, text, replyToId, keys);
      return res.data.message_id;
    },
    [locale],
  );

  const replaceOptimisticId = useCallback((optimisticId: string, realId: string) => {
    setChats((prev) =>
      prev.map((chat) => ({
        ...chat,
        messages: chat.messages.map((m) =>
          m.id === optimisticId
            ? { ...m, id: realId, status: undefined, pendingFiles: undefined }
            : m,
        ),
        // The list preview holds its own copy of the sent message; give it the real
        // id too, so a later delete (#186) or seen update can find it.
        last_message:
          chat.last_message?.id === optimisticId
            ? { ...chat.last_message, id: realId, status: undefined, pendingFiles: undefined }
            : chat.last_message,
      })),
    );
  }, []);

  const setMessageStatus = useCallback(
    (chatId: string, messageId: string, status: MessageSendStatus | undefined) => {
      setChats((prev) =>
        prev.map((chat) => {
          if (chat.id !== chatId) return chat;
          return {
            ...chat,
            messages: chat.messages.map((m) => (m.id === messageId ? { ...m, status } : m)),
          };
        }),
      );
    },
    [],
  );

  const removeMessage = useCallback((chatId: string, messageId: string) => {
    setChats((prev) =>
      prev.map((chat) => {
        if (chat.id !== chatId) return chat;
        return { ...chat, messages: chat.messages.filter((m) => m.id !== messageId) };
      }),
    );
  }, []);

  // Delete one of my messages (#186). It turns into a placeholder right away; if
  // the server refuses, it's put back and the error is passed on to show.
  const deleteMessage = useCallback(
    async (chatId: string, messageId: string) => {
      const message = chats.find((c) => c.id === chatId)?.messages.find((m) => m.id === messageId);
      if (!message) return;
      setChats((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? withDeletedMessage(c, messageId, new Date().toISOString(), currentUserIdRef.current)
            : c,
        ),
      );
      try {
        await deleteChatMessage(localeRef.current, messageId);
      } catch (e) {
        setChats((prev) =>
          prev.map((c) => (c.id === chatId ? withRestoredMessage(c, message) : c)),
        );
        throw e;
      }
    },
    [chats],
  );

  const loadOlder = useCallback(
    async (chatId: string): Promise<number> => {
      const chat = chats.find((c) => c.id === chatId);
      if (!chat || chat.messages.length === 0) return 0;

      // The server page size is hard-coded at 20, too short a scroll runway per fetch —
      // batch several pages per load, then prepend them in a single state update so the
      // scroll-position correction in ChatWindow runs exactly once.
      const PAGES_PER_LOAD = 3;
      const SERVER_PAGE_SIZE = 20;
      const batch: Message[] = [];
      let cursorMs = Math.min(...chat.messages.map((m) => new Date(m.created_at).getTime()));

      for (let i = 0; i < PAGES_PER_LOAD; i++) {
        const res = await getOlderMessages(locale, chatId, cursorMs);
        if (res.data.length === 0) break;
        batch.push(...res.data);
        cursorMs = Math.min(...res.data.map((m) => new Date(m.created_at).getTime()));
        if (res.data.length < SERVER_PAGE_SIZE) break; // last page reached
      }

      if (batch.length > 0) {
        setChats((prev) =>
          prev.map((c) => {
            if (c.id !== chatId) return c;
            // Guard against page-boundary duplicates (the API has no cursor tiebreaker)
            const existing = new Set(c.messages.map((m) => m.id));
            const fresh = batch.filter((m) => !existing.has(m.id));
            return { ...c, messages: [...fresh, ...c.messages] };
          }),
        );
      }
      return batch.length;
    },
    [locale, chats],
  );

  const addOptimisticMessage = useCallback((message: Message) => {
    setChats((prev) => {
      const idx = prev.findIndex((c) => c.id === message.chat_id);
      if (idx === -1) return prev;
      const chat = prev[idx];
      if (chat.messages.some((m) => m.id === message.id)) return prev;
      const updated = { ...chat, messages: [...chat.messages, message], last_message: message };
      // Sending bumps the conversation to the top, like any other new activity
      return [updated, ...prev.slice(0, idx), ...prev.slice(idx + 1)];
    });
  }, []);

  // Stable return object: this is passed straight to ChatContext.Provider, so an
  // unmemoized literal would re-render every consumer on every layout render
  return useMemo(
    () => ({
      chats,
      loading,
      currentUserId,
      connectionStatus,
      hasMoreChats,
      loadingMoreChats,
      subscriptionRequired,
      openChat,
      send,
      loadOlder,
      loadMessages,
      loadMoreChats,
      addOptimisticMessage,
      replaceOptimisticId,
      setMessageStatus,
      removeMessage,
      deleteMessage,
      resync,
    }),
    [
      chats,
      loading,
      currentUserId,
      connectionStatus,
      hasMoreChats,
      loadingMoreChats,
      subscriptionRequired,
      openChat,
      send,
      loadOlder,
      loadMessages,
      loadMoreChats,
      addOptimisticMessage,
      replaceOptimisticId,
      setMessageStatus,
      removeMessage,
      deleteMessage,
      resync,
    ],
  );
}
