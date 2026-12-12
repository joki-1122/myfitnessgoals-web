'use client';

import { useAdmin } from '../../_components/admin-context';
import { ExerciseTemplatesTab } from '../../_components/exercise-templates-tab';

export default function ExercisesPage() {
  const { token } = useAdmin();
  return (
    <div className="p-6">
      <ExerciseTemplatesTab token={token} tableMaxHeight="calc(100vh - 285px)" />
    </div>
  );
}
