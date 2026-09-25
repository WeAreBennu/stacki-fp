// Single-island composition: RequireAuth + UserManagement in one .tsx file
// so Astro sees one client:load component, not two nested islands.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { UserManagement } from './UserManagement';

export function UserManagementPage({ usPersonVerifierId }: { usPersonVerifierId?: string }) {
  return (
    <RequireAuth allowedRoles={['admin', 'developer']}>
      <UserManagement usPersonVerifierId={usPersonVerifierId} />
    </RequireAuth>
  );
}
