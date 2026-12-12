import type { Chat } from '@/models/chat';

export interface ChatPartner {
  name: string;
  image?: string;
  initials: string;
  id: string;
}

// Resolve "the other person" in a chat for display — single source of truth for
// name/avatar/initials across the list panel, window, bubble and sidebar.
// The participant is resolved server-side (GET /api/v1/chat), so this just formats it.
export function getChatPartner(chat: Chat): ChatPartner {
  const p = chat.participant;
  const first = (p?.first_name ?? '').trim();
  const last = (p?.last_name ?? '').trim();
  const name = `${first} ${last}`.trim();
  const initials = `${first[0] ?? ''}${last[0] ?? ''}`.trim();
  return {
    name: name || '—',
    image: p?.profile_image_url ?? undefined,
    initials: initials || '?',
    id: p?.id ?? '',
  };
}

export function hasUnread(chat: Chat): boolean {
  return chat.unread_count > 0;
}

export function countUnread(chats: Chat[]): number {
  return chats.reduce((n, chat) => n + chat.unread_count, 0);
}
