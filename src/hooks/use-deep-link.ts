'use client';

import { useCallback } from 'react';

export function useDeepLink() {
  const attemptDeepLink = useCallback((url: string, onFallback: () => void, timeoutMs = 1500) => {
    let fallbackTimer: ReturnType<typeof setTimeout>;

    const handleBlur = () => {
      clearTimeout(fallbackTimer);
      window.removeEventListener('blur', handleBlur);
    };

    fallbackTimer = setTimeout(() => {
      window.removeEventListener('blur', handleBlur);
      onFallback();
    }, timeoutMs);

    window.addEventListener('blur', handleBlur);

    window.location.href = url;
  }, []);

  return { attemptDeepLink };
}
