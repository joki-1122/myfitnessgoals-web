'use client';

import { useEffect, useState } from 'react';
import { isPhoneLoginBlocked } from '@/lib/auth-session';

export type ViewerAuth = 'anonymous' | 'athlete' | 'trainer';
export type StorePlatform = 'ios' | 'android' | null;

export interface ProfileViewer {
  auth: ViewerAuth;
  /** Phones can't log in on the web, so they are sent to the app (#209). */
  isPhone: boolean;
  platform: StorePlatform;
}

// Default to an anonymous desktop visitor on both the server and the first client
// render, so hydration matches. The effect swaps in the real state after mount.
export function useProfileViewer(): ProfileViewer {
  const [viewer, setViewer] = useState<ProfileViewer>({
    auth: 'anonymous',
    isPhone: false,
    platform: null,
  });

  useEffect(() => {
    let auth: ViewerAuth = 'anonymous';
    try {
      if (localStorage.getItem('accessToken')) {
        const accountType = localStorage.getItem('accountType');
        auth = accountType === 'athlete' || accountType === 'client' ? 'athlete' : 'trainer';
      }
    } catch {
      // Storage blocked: treat as a guest
    }
    const ua = navigator.userAgent;
    const platform: StorePlatform = /iPhone|iPad|iPod/i.test(ua)
      ? 'ios'
      : /Android/i.test(ua)
        ? 'android'
        : null;
    setViewer({ auth, isPhone: isPhoneLoginBlocked(), platform });
  }, []);

  return viewer;
}
