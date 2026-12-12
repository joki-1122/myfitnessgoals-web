'use client';

import { useAdmin } from '../../_components/admin-context';
import { FailedPaymentsTab } from '../../_components/failed-payments-tab';

export default function FailedPaymentsPage() {
  const { token } = useAdmin();
  return (
    <div className="p-6">
      <FailedPaymentsTab token={token} tableMaxHeight="calc(100vh - 200px)" />
    </div>
  );
}
