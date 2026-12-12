'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

export default function AuthError() {
  return (
    <Suspense fallback={<AuthErrorContent />}>
      <AuthErrorInner />
    </Suspense>
  );
}

function AuthErrorInner() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  return <AuthErrorContent error={error} />;
}

function AuthErrorContent({ error }: { error?: string | null }) {
  return (
    <div className="max-w-md mx-auto mt-8 p-8 rounded-xl bg-card border border-border/60">
      <h1 className="text-[26px] sm:text-[28px] font-light tracking-tight text-foreground mb-3">
        Authentication Error
      </h1>
      <p className="mb-5 text-sm text-muted-foreground">
        {error === 'Configuration' && 'There is a problem with the server configuration.'}
        {error === 'AccessDenied' && 'You do not have permission to sign in.'}
        {error === 'Verification' && 'The verification token has expired or been used.'}
        {!error && 'An unexpected error occurred during authentication.'}
      </p>
      <Link
        href="/admin/login"
        className="inline-flex items-center justify-center bg-primary text-primary-foreground h-10 px-5 rounded-full hover:bg-primary-hover transition-colors text-sm font-normal"
      >
        Try Again
      </Link>
    </div>
  );
}
