'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ChatWindow } from '../_components/chat-window';
import { useChatContext } from '@/context/chat-context';

export default function ChatThreadPage() {
  const params = useParams();
  const chatId = params?.chatId as string;
  const { openChat } = useChatContext();
  const router = useRouter();
  const searchParams = useSearchParams();
  // A suggested message (?draft=) is read once, then dropped from the URL so a
  // reload or a later visit doesn't bring it back.
  const [draft] = useState(() => searchParams.get('draft') ?? undefined);
  useEffect(() => {
    if (searchParams.has('draft')) router.replace(`/chat/${chatId}`, { scroll: false });
  }, [searchParams, router, chatId]);

  useEffect(() => {
    if (chatId) openChat(chatId);
  }, [chatId, openChat]);

  return <ChatWindow chatId={chatId} draft={draft} />;
}
