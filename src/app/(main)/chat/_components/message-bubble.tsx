'use client';

import { format } from 'date-fns';
import { useTranslations } from 'next-intl';
import {
  AlertCircle,
  Ban,
  Check,
  CheckCheck,
  Clock3,
  Download,
  FileIcon,
  MoreHorizontal,
  Reply,
  Trash2,
} from 'lucide-react';
import Image from 'next/image';
import type { SyntheticEvent } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { Message, MessageReply } from '@/models/chat';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  showTime?: boolean;
  onRetry?: (message: Message) => void;
  onDiscard?: (message: Message) => void;
  /** Offered on my own sent messages (#186). */
  onDelete?: (message: Message) => void;
  /** Offered on any delivered message (#307). */
  onReply?: (message: Message) => void;
  /** Name shown above a quoted message ("You" or the other person). */
  senderName?: (senderId: string) => string;
  /** Jump to the quoted message. */
  onQuoteClick?: (messageId: string) => void;
  /** 0–100 while this message's files upload (#325). */
  uploadProgress?: number;
}

type ChatT = (key: string) => string;

/** One-line text for a quoted message: its text, or what it contained (#307). */
export function replyPreviewText(reply: MessageReply | null | undefined, t: ChatT): string {
  if (!reply) return t('reply_unavailable');
  if (reply.deleted_at) return t('message_deleted');
  if (reply.text) return reply.text;
  return assetsLabel(reply.message_assets, t);
}

/** What a message's files are, for one-line previews: voice message, video or attachment. */
export function assetsLabel(assets: { url: string; mime_type?: string }[], t: ChatT): string {
  if (assets.length === 0) return '';
  if (assets.some((a) => isAudioAsset(a.url, a.mime_type))) return t('voice_message');
  if (assets.every((a) => isVideoAsset(a.url, a.mime_type))) return t('video');
  return t('attachment');
}

/** The quote preview a reply carries, built locally for an optimistic send. */
export function toMessageReply(message: Message): MessageReply {
  return {
    id: message.id,
    sender_id: message.sender_id,
    text: message.text.length > 200 ? `${message.text.slice(0, 200)}…` : message.text,
    deleted_at: message.deleted_at,
    message_assets: message.message_assets,
  };
}

export function isImageAsset(url: string, mimeType?: string) {
  if (mimeType) return mimeType.startsWith('image/');
  return /\.(jpg|jpeg|png|gif|webp|heic)(\?|$)/i.test(url);
}

// Only one chat video or voice message plays at a time (#222): starting one
// pauses the rest, like other chat apps
function pauseOtherMedia(e: SyntheticEvent<HTMLMediaElement>) {
  document.querySelectorAll<HTMLMediaElement>('video, audio').forEach((el) => {
    if (el !== e.currentTarget && !el.paused) el.pause();
  });
}

// Formats browsers can play in a <video> element; others stay a download link
export function isVideoAsset(url: string, mimeType?: string) {
  if (mimeType) return mimeType.startsWith('video/');
  return /\.(mp4|m4v|mov|webm)(\?|$)/i.test(url);
}

// The API returns no mime_type on assets — URL-extension sniffing is the only
// option today (asset URLs are permanent and keep their extension)
export function isAudioAsset(url: string, mimeType?: string) {
  if (mimeType) return mimeType.startsWith('audio/');
  return /\.(m4a|mp3|ogg|oga|opus|aac|wav|flac)(\?|$)/i.test(url);
}

export function MessageBubble({
  message,
  isOwn,
  showTime,
  onRetry,
  onDiscard,
  onDelete,
  onReply,
  senderName,
  onQuoteClick,
  uploadProgress,
}: MessageBubbleProps) {
  const t = useTranslations('Chat');
  const isDeleted = !!message.deleted_at;
  const isFailed = message.status === 'failed';
  const isSending = message.status === 'sending';
  // Only messages the server has (no local status) can be replied to or deleted
  const isDelivered = !message.status && !isDeleted;
  const canDelete = isOwn && !!onDelete && isDelivered;
  const canReply = !!onReply && isDelivered;
  const isReply = !isDeleted && !!message.reply_to_message_id;

  return (
    <div className={cn('flex flex-col gap-0.5 w-full', isOwn ? 'items-end' : 'items-start')}>
      {/* The options button sits on the inner side: left of my bubbles, right of theirs */}
      <div
        className={cn(
          'group flex w-full items-center gap-1 justify-end',
          !isOwn && 'flex-row-reverse',
        )}
      >
        {(canDelete || canReply) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={t('message_actions')}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-0 transition-opacity hover:bg-muted focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={isOwn ? 'end' : 'start'}>
              {canReply && (
                <DropdownMenuItem onSelect={() => onReply(message)}>
                  <Reply className="h-4 w-4 mr-2" />
                  {t('reply')}
                </DropdownMenuItem>
              )}
              {canDelete && (
                <DropdownMenuItem
                  onSelect={() => onDelete(message)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  {t('delete_message')}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <div
          className={cn(
            'max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
            isOwn
              ? 'bg-primary text-primary-foreground rounded-br-sm'
              : 'bg-secondary dark:bg-secondary/60 text-foreground rounded-bl-sm',
            isDeleted && 'opacity-50 italic',
            isFailed && 'opacity-70',
          )}
        >
          {/* Quoted message (#307) */}
          {isReply && (
            <button
              type="button"
              onClick={() => message.reply_to && onQuoteClick?.(message.reply_to.id)}
              className={cn(
                'mb-1.5 block w-full min-w-0 rounded-lg border-l-2 px-2.5 py-1.5 text-left text-xs',
                isOwn
                  ? 'border-primary-foreground/70 bg-primary-foreground/15'
                  : 'border-primary bg-background/70',
              )}
            >
              {message.reply_to && senderName && (
                <span className="block font-medium">{senderName(message.reply_to.sender_id)}</span>
              )}
              <span
                className={cn(
                  'line-clamp-2 break-words opacity-80',
                  (!message.reply_to || message.reply_to.deleted_at) && 'italic',
                )}
              >
                {replyPreviewText(message.reply_to, t)}
              </span>
            </button>
          )}

          {/* Attachments */}
          {!isDeleted && message.message_assets.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {message.message_assets.map((asset) =>
                isImageAsset(asset.url, asset.mime_type) ? (
                  <a
                    key={asset.id}
                    href={asset.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <div className="relative h-40 w-40 rounded-lg overflow-hidden">
                      <Image
                        src={asset.url}
                        alt="Attachment"
                        fill
                        className="object-cover"
                        sizes="160px"
                      />
                    </div>
                  </a>
                ) : isVideoAsset(asset.url, asset.mime_type) ? (
                  // Inline player (#222); its own controls cover full screen
                  <video
                    key={asset.id}
                    controls
                    playsInline
                    preload="metadata"
                    // #t=0.1 makes Safari show the first frame instead of a black box
                    src={`${asset.url}#t=0.1`}
                    onPlay={pauseOtherMedia}
                    aria-label={t('video')}
                    className="max-h-80 w-64 max-w-full rounded-lg bg-black"
                  />
                ) : isAudioAsset(asset.url, asset.mime_type) ? (
                  <audio
                    key={asset.id}
                    controls
                    preload="metadata"
                    src={asset.url}
                    onPlay={pauseOtherMedia}
                    className="h-10 w-60 max-w-full"
                    aria-label={t('voice_message')}
                  />
                ) : (
                  <a
                    key={asset.id}
                    href={asset.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      'flex items-center gap-2 rounded-lg px-3 py-2 text-xs',
                      isOwn ? 'bg-white/20 hover:bg-white/30' : 'bg-black/5 hover:bg-black/10',
                      'transition-colors',
                    )}
                  >
                    <FileIcon className="h-4 w-4 shrink-0" />
                    <span className="truncate max-w-[120px]">{t('file')}</span>
                    <Download className="h-3 w-3 shrink-0" />
                  </a>
                ),
              )}
            </div>
          )}

          {/* Text */}
          {isDeleted ? (
            <p className="flex items-center gap-1.5">
              <Ban className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {t('message_deleted')}
            </p>
          ) : (
            message.text && <p className="whitespace-pre-wrap break-words">{message.text}</p>
          )}
        </div>
      </div>

      {/* Failed: always visible, with retry/discard */}
      {isFailed && (
        <div className="flex items-center gap-2 px-1">
          <AlertCircle className="h-3 w-3 text-destructive" />
          <span className="text-[10px] text-destructive">{t('not_delivered')}</span>
          {onRetry && (
            <button
              onClick={() => onRetry(message)}
              className="text-[10px] font-medium text-primary hover:underline"
            >
              {t('retry')}
            </button>
          )}
          {onDiscard && (
            <button
              onClick={() => onDiscard(message)}
              className="text-[10px] text-muted-foreground hover:underline"
            >
              {t('discard')}
            </button>
          )}
        </div>
      )}

      {/* Time + delivery status */}
      {showTime && !isFailed && (
        <div className={cn('flex items-center gap-1 px-1', isOwn ? 'flex-row-reverse' : '')}>
          <span className="text-[10px] text-muted-foreground">
            {format(new Date(message.created_at), 'HH:mm')}
          </span>
          {isOwn && isSending && uploadProgress !== undefined && (
            <span className="text-[10px] tabular-nums text-muted-foreground">
              {t('uploading', { percent: uploadProgress })}
            </span>
          )}
          {isOwn &&
            (isSending ? (
              <Clock3 className="h-3 w-3 text-muted-foreground" />
            ) : message.seen ? (
              <CheckCheck className="h-3 w-3 text-primary" />
            ) : (
              <Check className="h-3 w-3 text-muted-foreground" />
            ))}
        </div>
      )}
    </div>
  );
}
