'use client';

import { useEffect, useState } from 'react';
import {
  Share2,
  Copy,
  Check,
  MessageCircle,
  Facebook,
  Twitter,
  Download,
  Loader2,
  ImageIcon,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface ShareButtonProps {
  url: string;
  slug: string;
  locale: string;
  trainerName: string;
  headline?: string;
  labels: {
    share: string;
    copyLink: string;
    copied: string;
    shareOn: string;
    storyCard: string;
    storyCardDownloading: string;
  };
}

export function ShareButton({
  url,
  slug,
  locale,
  trainerName,
  headline,
  labels,
}: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);
  // Start false (matches SSR), update after mount so hydration never mismatches
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setCanNativeShare('share' in navigator);
  }, []);

  const shareText = headline ? `${trainerName} — ${headline}` : trainerName;

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title: trainerName, text: shareText, url });
    } catch {
      // User cancelled — do nothing
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const el = document.createElement('input');
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadStoryCard = async () => {
    setDownloadingCard(true);
    setOpen(false);
    try {
      const res = await fetch(`/api/story-card/${slug}?locale=${locale}`);
      if (!res.ok) throw new Error('Failed to generate card');
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = `${trainerName.replace(/\s+/g, '-').toLowerCase()}-story.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);
    } catch {
      // Fallback: open in new tab
      window.open(`/api/story-card/${slug}?locale=${locale}`, '_blank');
    } finally {
      setDownloadingCard(false);
    }
  };

  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(shareText);

  const socialLinks = [
    {
      label: 'WhatsApp',
      icon: MessageCircle,
      href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      color: 'text-[#25D366]',
    },
    {
      label: 'Facebook',
      icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      color: 'text-[#1877F2]',
    },
    {
      label: 'X',
      icon: Twitter,
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`,
      color: 'text-foreground',
    },
  ];

  const triggerClass =
    'inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50';

  // Mobile: native share sheet, story card as separate button
  if (canNativeShare) {
    return (
      <div className="flex items-center gap-2">
        <button onClick={handleNativeShare} className={triggerClass} aria-label={labels.share}>
          <Share2 className="h-3.5 w-3.5" />
          {labels.share}
        </button>
        <button
          onClick={downloadStoryCard}
          disabled={downloadingCard}
          className={triggerClass}
          aria-label={labels.storyCard}
        >
          {downloadingCard ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ImageIcon className="h-3.5 w-3.5" />
          )}
          {downloadingCard ? labels.storyCardDownloading : labels.storyCard}
        </button>
      </div>
    );
  }

  // Desktop: popover with all options
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className={triggerClass} aria-label={labels.share}>
          <Share2 className="h-3.5 w-3.5" />
          {labels.share}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-52 p-2" align="start" side="bottom">
        {/* Copy link */}
        <button
          onClick={copyLink}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary transition-colors"
        >
          {copied ? (
            <Check className="h-4 w-4 text-success shrink-0" />
          ) : (
            <Copy className="h-4 w-4 text-muted-foreground shrink-0" />
          )}
          {copied ? labels.copied : labels.copyLink}
        </button>

        {/* Story card download */}
        <button
          onClick={downloadStoryCard}
          disabled={downloadingCard}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary transition-colors disabled:opacity-50"
        >
          {downloadingCard ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground shrink-0" />
          ) : (
            <Download className="h-4 w-4 text-muted-foreground shrink-0" />
          )}
          {downloadingCard ? labels.storyCardDownloading : labels.storyCard}
        </button>

        <div className="my-1.5 h-px bg-border" />

        {/* Social share */}
        <p className="px-3 pb-1 text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
          {labels.shareOn}
        </p>
        {socialLinks.map(({ label, icon: Icon, href, color }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary transition-colors"
          >
            <Icon className={`h-4 w-4 shrink-0 ${color}`} />
            {label}
          </a>
        ))}
      </PopoverContent>
    </Popover>
  );
}
