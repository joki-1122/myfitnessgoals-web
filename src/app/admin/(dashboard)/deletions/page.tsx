'use client';

import { useAdmin } from '../../_components/admin-context';
import { DeletionMonitorTab } from '../../_components/deletion-monitor-tab';
import { useState, useEffect } from 'react';
import { getAdminStats, type AdminStats } from '@/lib/adminServices';

export default function DeletionsPage() {
  const { token } = useAdmin();
  const [stats, setStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    getAdminStats(token)
      .then(setStats)
      .catch(() => setStats(null));
  }, [token]);

  return (
    <div className="p-6">
      <DeletionMonitorTab
        token={token}
        staleCount={stats?.stale_in_progress_deletions ?? 0}
        tableMaxHeight="calc(100vh - 200px)"
      />
    </div>
  );
}
