'use client';

import { useAdmin } from '../_components/admin-context';
import AdminDashboard from '../_components/admin-dashboard';

export default function DashboardPage() {
  const { token } = useAdmin();
  return <AdminDashboard token={token} />;
}
