'use client';

import { useAdmin } from '../../_components/admin-context';
import { AffiliateProgramTab } from '../../_components/affiliate-program-tab';

export default function AffiliatesPage() {
  const { token } = useAdmin();
  return (
    <div className="p-6">
      <AffiliateProgramTab token={token} tableMaxHeight="calc(100vh - 200px)" />
    </div>
  );
}
