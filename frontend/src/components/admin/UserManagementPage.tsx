// Single-island composition: RequireAuth + UserManagement in one .tsx file
// so Astro sees one client:load component, not two nested islands.
// currentUserId comes from the server (Astro.locals.user) so the table can
// mark your own row without another request.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { UserManagement } from './UserManagement';

export function UserManagementPage({ currentUserId }: { currentUserId?: string }) {
  return (
    <RequireAuth allowedRoles={['admin', 'developer']}>
      <UserManagement currentUserId={currentUserId} />
    </RequireAuth>
  );
}
