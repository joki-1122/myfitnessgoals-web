'use client';

import { useState, useRef, useCallback, useEffect, KeyboardEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Send, Paperclip, Reply, Smile, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { MAX_ATTACHMENT_TOTAL_BYTES } from '@/lib/services';
import { cn } from '@/lib/utils';

const MAX_FILES = 5;

// Curated set — discoverability beats completeness for a 1:1 coaching chat;
// the OS picker (Win+. / Cmd+Ctrl+Space) covers the long tail
const EMOJIS = [
  '👍',
  '💪',
  '🔥',
  '😊',
  '😂',
  '❤️',
  '🙏',
  '👏',
  '🎉',
  '✅',
  '💯',
  '⚡',
  '🏋️',
  '🏃',
  '🥗',
  '🍎',
  '💧',
  '😅',
  '😍',
  '🤔',
  '😴',
  '😮',
  '😢',
  '👌',
  '🙌',
  '🤝',
  '😎',
  '🤩',
  '✨',
  '⏰',
  '📅',
  '❌',
  '😤',
  '🫡',
  '🤗',
  '😇',
];

interface MessageInputProps {
  onSend: (text: string, files?: File[]) => Promise<void>;
  disabled?: boolean;
  /** The message being replied to (#307), shown above the input */
  replyTo?: { author: string; text: string } | null;
  onCancelReply?: () => void;
  /** Text to start with, e.g. a suggested check-in from the trainer's client view. Never sent on its own. */
  initialText?: string;
}

export function MessageInput({
  onSend,
  disabled,
  replyTo,
  onCancelReply,
  initialText,
}: MessageInputProps) {
  const t = useTranslations('Chat');
  const [text, setText] = useState(initialText ?? '');
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  // Shown when picked files are over the size limit (#325), instead of ignoring them
  const [fileError, setFileError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Synchronous re-entry guard — the `sending` state lags a render, so a fast
  // double Enter could otherwise slip past `canSend` and send twice
  const sendingRef = useRef(false);

  // Focus the input when the chat opens (component remounts per chat via key={chatId}).
  // Desktop only — on mobile this would pop the keyboard over half the conversation.
  useEffect(() => {
    if (window.innerWidth >= 768) textareaRef.current?.focus();
  }, []);

  // Starting a reply puts the cursor in the input
  useEffect(() => {
    if (replyTo) textareaRef.current?.focus();
  }, [replyTo]);

  const canSend = (text.trim() || files.length > 0) && !sending && !disabled;

  const handleSend = useCallback(async () => {
    if (!canSend || sendingRef.current) return;
    sendingRef.current = true;
    const msgText = text.trim();
    const msgFiles = files.length > 0 ? [...files] : undefined;
    setText('');
    setFiles([]);
    setSending(true);
    try {
      await onSend(msgText, msgFiles);
    } catch {
      // onSend normally handles its own failures (optimistic bubble + retry), but if
      // it does throw, restore the draft so the message isn't silently lost — unless
      // the user already started typing a new one
      setText((cur) => (cur.length > 0 ? cur : msgText));
      if (msgFiles) setFiles((cur) => (cur.length > 0 ? cur : msgFiles));
    } finally {
      sendingRef.current = false;
      setSending(false);
      textareaRef.current?.focus();
    }
  }, [canSend, text, files, onSend]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape' && replyTo) {
      e.preventDefault();
      onCancelReply?.();
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFiles = (picked: FileList | null) => {
    if (!picked) return;
    const arr = Array.from(picked);
    const next = [...files, ...arr].slice(0, MAX_FILES);
    const totalBytes = next.reduce((sum, f) => sum + f.size, 0);
    if (totalBytes > MAX_ATTACHMENT_TOTAL_BYTES) {
      setFileError(t('files_too_large', { mb: MAX_ATTACHMENT_TOTAL_BYTES / 1024 / 1024 }));
      return;
    }
    setFileError(null);
    setFiles(next);
  };

  const removeFile = (idx: number) => {
    setFileError(null);
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  // Insert at the caret (textarea keeps its selection while unfocused, so this
  // works even though the popover holds focus). Popover stays open for multi-pick;
  // focus returns to the textarea when it closes.
  const insertEmoji = (emoji: string) => {
    const el = textareaRef.current;
    if (!el) {
      setText((prev) => prev + emoji);
      return;
    }
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? start;
    setText(text.slice(0, start) + emoji + text.slice(end));
    requestAnimationFrame(() => {
      const pos = start + emoji.length;
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <div className="border-t border-border/40 bg-card px-4 py-3 flex-shrink-0">
      {/* Replying to (#307) */}
      {replyTo && (
        <div className="mb-2 flex items-start gap-2 rounded-lg border-l-2 border-primary bg-secondary/50 px-3 py-2">
          <Reply className="h-4 w-4 mt-0.5 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0 flex-1 text-xs">
            <p className="font-medium text-foreground">
              {t('replying_to', { name: replyTo.author })}
            </p>
            <p className="truncate text-muted-foreground">{replyTo.text}</p>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            aria-label={t('cancel_reply')}
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {fileError && (
        <p role="alert" className="mb-2 text-xs text-destructive">
          {fileError}
        </p>
      )}

      {/* File previews */}
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {files.map((f, i) => (
            <div
              key={i}
              className="flex items-center gap-1.5 bg-secondary rounded-md px-2.5 py-1 text-xs"
            >
              <span className="truncate max-w-[120px]">{f.name}</span>
              <button
                onClick={() => removeFile(i)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-end gap-2">
        {/* Unified input pill (WhatsApp/Telegram pattern): emoji + text + attach live
            inside one container so the input owns the full row width visually */}
        <div
          className={cn(
            'flex-1 flex items-end gap-0.5 min-w-0',
            'bg-secondary/40 rounded-2xl pl-1.5 pr-1.5 py-1',
            'focus-within:ring-1 focus-within:ring-ring transition-shadow',
          )}
        >
          {/* Emoji */}
          <Popover
            open={emojiOpen}
            onOpenChange={(open) => {
              setEmojiOpen(open);
              if (!open) requestAnimationFrame(() => textareaRef.current?.focus());
            }}
          >
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 flex-shrink-0 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary"
                disabled={disabled}
                title={t('emoji')}
              >
                <Smile className="h-[18px] w-[18px]" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" side="top" className="w-auto p-2">
              <div className="grid grid-cols-6 gap-0.5">
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => insertEmoji(emoji)}
                    className="h-8 w-8 flex items-center justify-center rounded-md text-lg hover:bg-secondary transition-colors"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          {/* Text input — transparent, the pill provides the visual chrome */}
          <Textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('input_placeholder')}
            disabled={disabled}
            rows={1}
            className={cn(
              'flex-1 min-h-[32px] max-h-[120px] resize-none px-1.5 py-1.5 text-sm',
              'bg-transparent dark:bg-transparent border-0 shadow-none rounded-none',
              'focus-visible:ring-0 focus-visible:border-0',
            )}
          />

          {/* Attach */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 flex-shrink-0 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary"
            onClick={() => fileRef.current?.click()}
            disabled={files.length >= MAX_FILES || disabled}
            title={t('attachment')}
          >
            <Paperclip className="h-[18px] w-[18px]" />
          </Button>
          <input
            ref={fileRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
            accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
          />
        </div>

        {/* Send — the only element outside the pill */}
        <Button
          type="button"
          size="icon"
          className="h-10 w-10 flex-shrink-0 rounded-full"
          onClick={handleSend}
          disabled={!canSend}
        >
          <Send className="h-[18px] w-[18px]" />
        </Button>
      </div>
    </div>
  );
}
