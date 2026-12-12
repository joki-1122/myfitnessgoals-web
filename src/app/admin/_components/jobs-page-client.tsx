'use client';

import { useAdmin } from './admin-context';
import { JobsQaTab } from './jobs-qa-tab';

export function JobsPageClient() {
  const { token } = useAdmin();
  return (
    <div className="p-6">
      <JobsQaTab token={token} />
    </div>
  );
}
