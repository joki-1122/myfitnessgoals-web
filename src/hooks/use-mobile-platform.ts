'use client';

import { useState, useEffect } from 'react';

interface MobilePlatform {
  isMobile: boolean;
  platform: 'ios' | 'android' | null;
}

export function useMobilePlatform(): MobilePlatform {
  const [result, setResult] = useState<MobilePlatform>({
    isMobile: false,
    platform: null,
  });

  useEffect(() => {
    const userAgent = navigator.userAgent.toLowerCase();
    const isMobile = /iphone|ipod|android.*mobile|mobile.*android/i.test(navigator.userAgent);

    if (!isMobile) {
      setResult({ isMobile: false, platform: null });
      return;
    }

    if (/iphone|ipod/.test(userAgent)) {
      setResult({ isMobile: true, platform: 'ios' });
    } else if (/android/.test(userAgent)) {
      setResult({ isMobile: true, platform: 'android' });
    } else {
      setResult({ isMobile: false, platform: null });
    }
  }, []);

  return result;
}
