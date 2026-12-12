'use client';

import { useAdmin } from '../../_components/admin-context';
import { AdminActivityTab } from '../../_components/admin-activity-tab';

export default function ActivityPage() {
  const { token } = useAdmin();
  return (
    <div className="p-6">
      <AdminActivityTab token={token} tableMaxHeight="calc(100vh - 280px)" />
    </div>
  );
}
