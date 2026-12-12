'use client';

import { type RefObject, useEffect } from 'react';

/**
 * Keeps the focused form field, with its label and error message, in view while the
 * mobile keyboard is open (#201). Browsers only scroll the input itself into view,
 * and the keyboard's autofill bar can still cover it and the message below it.
 */
export function useKeepFocusedFieldVisible(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const container = containerRef.current;
    // Only touch devices have an on-screen keyboard; desktop keeps normal focus behaviour
    if (!container || !window.matchMedia('(pointer: coarse)').matches) return;

    let timer: ReturnType<typeof setTimeout> | undefined;

    const reveal = () => {
      const active = document.activeElement;
      if (!(active instanceof HTMLElement) || !container.contains(active)) return;
      if (!active.matches('input, textarea, select')) return;
      const field = active.closest<HTMLElement>('[data-slot="form-item"]') ?? active;
      field.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };

    // Wait for the keyboard to finish opening before measuring
    const revealSoon = () => {
      clearTimeout(timer);
      timer = setTimeout(reveal, 300);
    };

    container.addEventListener('focusin', revealSoon);
    window.visualViewport?.addEventListener('resize', revealSoon);
    return () => {
      clearTimeout(timer);
      container.removeEventListener('focusin', revealSoon);
      window.visualViewport?.removeEventListener('resize', revealSoon);
    };
  }, [containerRef]);
}
