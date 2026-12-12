'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X, Play, Loader2 } from 'lucide-react';
import type { TrainerGalleryAsset } from '@/models/portfolio';

interface GalleryViewerProps {
  assets: TrainerGalleryAsset[];
}

export function GalleryViewer({ assets }: GalleryViewerProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [imgLoading, setImgLoading] = useState(false);

  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const open = useCallback((i: number) => {
    setImgLoading(true);
    setOpenIndex(i);
  }, []);

  const close = useCallback(() => {
    const restored = openIndex;
    setOpenIndex(null);
    setImgLoading(false);
    // Return focus to the tile that opened the lightbox
    requestAnimationFrame(() => {
      if (restored !== null) triggerRefs.current[restored]?.focus();
    });
  }, [openIndex]);

  const prev = useCallback(() => {
    setImgLoading(true);
    setOpenIndex((i) => (i !== null ? (i - 1 + assets.length) % assets.length : null));
  }, [assets.length]);

  const next = useCallback(() => {
    setImgLoading(true);
    setOpenIndex((i) => (i !== null ? (i + 1) % assets.length : null));
  }, [assets.length]);

  // Auto-focus close button when lightbox opens
  useEffect(() => {
    if (openIndex !== null) {
      requestAnimationFrame(() => closeBtnRef.current?.focus());
    }
  }, [openIndex !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard: ESC / arrows + focus trap
  useEffect(() => {
    if (openIndex === null) return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        return;
      }
      if (e.key === 'ArrowLeft') {
        prev();
        return;
      }
      if (e.key === 'ArrowRight') {
        next();
        return;
      }

      // Focus trap
      if (e.key === 'Tab') {
        const lightbox = document.getElementById('gallery-lightbox');
        if (!lightbox) return;
        const focusable = Array.from(
          lightbox.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => !el.closest('[aria-hidden]'));
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [openIndex, close, prev, next]);

  // Body scroll lock
  useEffect(() => {
    document.body.style.overflow = openIndex !== null ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [openIndex]);

  const current = openIndex !== null ? assets[openIndex] : null;

  return (
    <>
      {/* ── Grid ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
        {assets.map((asset, i) => (
          <button
            key={asset.id}
            ref={(el) => {
              triggerRefs.current[i] = el;
            }}
            onClick={() => open(i)}
            className="relative aspect-square rounded-lg overflow-hidden bg-secondary ring-1 ring-border/60 group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            aria-label={
              asset.caption ? `View: ${asset.caption}` : `View image ${i + 1} of ${assets.length}`
            }
          >
            {asset.type === 'image' ? (
              <Image
                src={asset.url}
                alt={asset.caption ?? ''}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 200px"
                className="object-cover motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-[1.03]"
              />
            ) : (
              <video
                src={asset.url}
                className="w-full h-full object-cover"
                muted
                playsInline
                preload="metadata"
                aria-hidden="true"
              />
            )}
            {asset.type === 'video' && (
              <div
                className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/35 transition-colors"
                aria-hidden="true"
              >
                <div className="w-10 h-10 rounded-full bg-black/60 flex items-center justify-center">
                  <Play className="h-4 w-4 text-white fill-white ms-0.5" />
                </div>
              </div>
            )}
            {asset.caption && (
              <div
                className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/70 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
                aria-hidden="true"
              >
                <p className="text-white text-xs truncate">{asset.caption}</p>
              </div>
            )}
          </button>
        ))}
      </div>

      {/* ── Lightbox ──────────────────────────────────────────────────── */}
      {current !== null && openIndex !== null && (
        <div
          id="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Gallery viewer — image ${openIndex + 1} of ${assets.length}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 backdrop-blur-sm"
          onClick={close}
        >
          {/* Close — 44px touch target */}
          <button
            ref={closeBtnRef}
            onClick={close}
            aria-label="Close gallery"
            className="absolute top-4 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Prev — 44px touch target */}
          {assets.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                prev();
              }}
              aria-label="Previous image"
              className="absolute left-3 sm:left-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}

          {/* Media — click inside does not close */}
          <div
            className="relative flex items-center justify-center w-[85vw] h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {current.type === 'image' ? (
              <>
                {/* Loading spinner while full-res fetches */}
                {imgLoading && (
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <Loader2 className="h-8 w-8 text-white/40 animate-spin" />
                  </div>
                )}
                <Image
                  key={current.url}
                  src={current.url}
                  alt={current.caption ?? `Image ${openIndex + 1}`}
                  fill
                  unoptimized
                  priority
                  className={`object-contain rounded-lg transition-opacity duration-200 ${imgLoading ? 'opacity-0' : 'opacity-100'}`}
                  onLoad={() => setImgLoading(false)}
                />
              </>
            ) : (
              <video
                key={current.url}
                src={current.url}
                className="max-h-[85vh] max-w-[85vw] rounded-lg"
                controls
                controlsList="nodownload noremoteplayback"
                disablePictureInPicture
                playsInline
                autoPlay
              />
            )}
          </div>

          {/* Caption + counter */}
          <div className="absolute bottom-5 inset-x-12 flex flex-col items-center gap-1.5 pointer-events-none">
            {current.caption && (
              <p className="text-sm text-white/80 text-center max-w-lg">{current.caption}</p>
            )}
            {assets.length > 1 && (
              <p className="text-xs text-white/35 tabular-nums">
                {openIndex + 1} / {assets.length}
              </p>
            )}
          </div>

          {/* Next — 44px touch target */}
          {assets.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                next();
              }}
              aria-label="Next image"
              className="absolute right-3 sm:right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
