'use client';

import { createContext, useContext } from 'react';
import type { Chat, Message, MessageSendStatus } from '@/models/chat';
import type { ChatConnectionStatus } from '@/hooks/useChat';

interface ChatContextValue {
  chats: Chat[];
  loading: boolean;
  currentUserId: string | null;
  connectionStatus: ChatConnectionStatus;
  hasMoreChats: boolean;
  loadingMoreChats: boolean;
  subscriptionRequired: boolean;
  openChat: (chatId: string) => void;
  send: (
    chatId: string,
    receiverId: string,
    text: string,
    files?: File[],
    replyToId?: string,
    /** 0–100 while files upload straight to storage (#325). */
    onUploadProgress?: (percent: number) => void,
  ) => Promise<string>;
  loadOlder: (chatId: string) => Promise<number>;
  loadMessages: (chatId: string) => Promise<void>;
  loadMoreChats: () => Promise<void>;
  addOptimisticMessage: (message: Message) => void;
  replaceOptimisticId: (optimisticId: string, realId: string) => void;
  setMessageStatus: (
    chatId: string,
    messageId: string,
    status: MessageSendStatus | undefined,
  ) => void;
  removeMessage: (chatId: string, messageId: string) => void;
  /** Deletes one of my sent messages for both participants (#186). */
  deleteMessage: (chatId: string, messageId: string) => Promise<void>;
  resync: () => Promise<void>;
}

export const ChatContext = createContext<ChatContextValue | null>(null);

export function useChatContext() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChatContext must be used within a ChatContext.Provider');
  return ctx;
}
