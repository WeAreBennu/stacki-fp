// Single-island composition: RequireAuth + UserManagement in one .tsx file
// so Astro sees one client:load component, not two nested islands.
// currentUserId, the viewer's role and the client sign-in mode come from the
// server (Astro.locals.user, auth_settings), so the table needs no extra request.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { UserManagement } from './UserManagement';
import type { ClientSignInMode } from '@/lib/auth/clientSignInMode';

interface UserManagementPageProps {
  currentUserId?: string;
  mode?: ClientSignInMode;
  canResetPasswords?: boolean;
}

export function UserManagementPage({ currentUserId, mode, canResetPasswords }: UserManagementPageProps) {
  return (
    <RequireAuth allowedRoles={['admin', 'developer']}>
      <UserManagement currentUserId={currentUserId} mode={mode} canResetPasswords={canResetPasswords} />
    </RequireAuth>
  );
}
