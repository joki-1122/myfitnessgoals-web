'use client';

import { useAdmin } from '../../_components/admin-context';
import { BillingInvoicesTab } from '../../_components/billing-invoices-tab';

export default function BillingPage() {
  const { token } = useAdmin();
  return (
    <div className="p-6">
      <BillingInvoicesTab token={token} tableMaxHeight="calc(100vh - 200px)" />
    </div>
  );
}
