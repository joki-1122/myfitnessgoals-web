export interface MessageAsset {
  id: string;
  message_id: string;
  url: string;
  created_at: string;
  mime_type?: string; // only set on optimistic (blob) assets
}

export type MessageSendStatus = 'sending' | 'failed';

/** What a reply shows of the message it quotes (#307). Deleted originals come
 *  with deleted_at set and no text or attachments. */
export interface MessageReply {
  id: string;
  sender_id: string;
  text: string;
  deleted_at: string | null;
  message_assets: MessageAsset[];
}

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  text: string;
  seen: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  message_assets: MessageAsset[];
  /** The earlier message this one replies to (#307) */
  reply_to_message_id?: string | null;
  /** Short preview of that message; null if it couldn't be loaded */
  reply_to?: MessageReply | null;
  /** Client-only delivery state for optimistic messages — never returned by the API */
  status?: MessageSendStatus;
  /** Client-only: original files kept so a failed send can be retried */
  pendingFiles?: File[];
}

export interface ChatParticipant {
  id: string;
  first_name: string;
  last_name: string;
  profile_image_url: string | null;
}

/**
 * Raw row returned by `GET /api/v1/chat` — the web chat-list endpoint. The server
 * resolves the OTHER party as `participant` and includes a last-message preview and
 * an unread count, so the client never has to join identity data itself.
 */
export interface ChatListItem {
  id: string;
  client_id: string;
  trainer_id: string;
  created_at: string;
  updated_at: string;
  participant: ChatParticipant;
  last_message: Message | null;
  unread_count: number;
}

/** Paginated envelope returned by `GET /api/v1/chat?limit=&cursor=` (keyset by activity). */
export interface ChatListPage {
  items: ChatListItem[];
  next_cursor: string | null;
  has_more: boolean;
}

/**
 * Working chat shape used across the UI. Built from a {@link ChatListItem}; `messages`
 * is loaded lazily when the conversation window opens (the list endpoint only carries
 * `last_message`), then grown by SSE and older-page fetches.
 */
export interface Chat {
  id: string;
  client_id: string;
  trainer_id: string;
  created_at: string;
  updated_at: string;
  participant: ChatParticipant;
  last_message: Message | null;
  unread_count: number;
  messages: Message[];
  /** Client-only: full history has been fetched for the window (vs. just the seeded preview) */
  messagesLoaded?: boolean;
}
