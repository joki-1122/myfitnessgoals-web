import { notFound } from 'next/navigation';

import { isProductionEnv } from '@/lib/env';
import { JobsPageClient } from '../../_components/jobs-page-client';

// VERCEL_ENV is injected at runtime, not during the CI Docker build, so the
// guard must run per-request rather than being baked in at build time.
export const dynamic = 'force-dynamic';

export default function JobsPage() {
  // Internal job/QA tooling is hidden in production; reachable only in dev/preview.
  if (isProductionEnv) notFound();
  return <JobsPageClient />;
}
