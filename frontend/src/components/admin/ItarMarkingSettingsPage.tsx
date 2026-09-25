// Single-island composition, like UserManagementPage.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { ItarMarkingSettings } from './ItarMarkingSettings';

export function ItarMarkingSettingsPage() {
  return (
    <RequireAuth allowedRoles={['admin']}>
      <ItarMarkingSettings />
    </RequireAuth>
  );
}
