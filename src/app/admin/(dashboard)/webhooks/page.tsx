'use client';

import { useAdmin } from '../../_components/admin-context';
import { WebhookTab } from '../../_components/webhook-tab';

export default function WebhooksPage() {
  const { token } = useAdmin();
  return (
    <div className="p-6">
      <WebhookTab token={token} tableMaxHeight="calc(100vh - 200px)" />
    </div>
  );
}
