// Single-island composition: RequireAuth + AuditLogViewer in one .tsx file
// so Astro sees one client:load component, not two nested islands.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { AuditLogViewer } from './AuditLogViewer';

export function AuditLogViewerPage() {
  return (
    <RequireAuth allowedRoles={['admin', 'developer']}>
      <AuditLogViewer />
    </RequireAuth>
  );
}
