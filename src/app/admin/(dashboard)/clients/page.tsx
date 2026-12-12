'use client';

import { useAdmin } from '../../_components/admin-context';
import { AdminClientsPage } from '../../_components/admin-clients-page';

export default function ClientsPage() {
  const { token } = useAdmin();
  return (
    <div className="p-6">
      <AdminClientsPage token={token} />
    </div>
  );
}
