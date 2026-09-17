// Single-island composition: RequireAuth + AdminDashboard in one .tsx file
// so Astro sees one client:load component, not two nested islands.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { AdminDashboard } from './AdminDashboard';

export function AdminDashboardPage() {
  return (
    <RequireAuth allowedRoles={['admin', 'developer']}>
      <AdminDashboard />
    </RequireAuth>
  );
}
