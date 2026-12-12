'use client';

import { useAdmin } from '../../_components/admin-context';
import { AdminActionsTab } from '../../_components/admin-actions-tab';

export default function ActionsPage() {
  const { token } = useAdmin();
  return (
    <div className="p-6">
      <AdminActionsTab token={token} tableMaxHeight="calc(100vh - 200px)" />
    </div>
  );
}
