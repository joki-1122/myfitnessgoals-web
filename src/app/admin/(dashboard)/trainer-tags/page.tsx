'use client';

import { useAdmin } from '../../_components/admin-context';
import { TrainerTagsTab } from '../../_components/trainer-tags-tab';

export default function TrainerTagsPage() {
  const { token } = useAdmin();
  return (
    <div className="p-6">
      <TrainerTagsTab token={token} tableMaxHeight="calc(100vh - 230px)" />
    </div>
  );
}
