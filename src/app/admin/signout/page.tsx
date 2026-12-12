'use client';

import { Suspense, useEffect } from 'react';
import { signOut } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';

export default function AdminSignout() {
  return (
    <Suspense fallback={null}>
      <AdminSignoutContent />
    </Suspense>
  );
}

function AdminSignoutContent() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const raw = searchParams.get('callbackUrl');
    const callbackUrl = raw && raw.startsWith('/') ? raw : '/admin';
    signOut({ callbackUrl });
  }, [searchParams]);

  return null;
}
