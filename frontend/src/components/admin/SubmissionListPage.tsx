// Single-island composition: RequireAuth + SubmissionList in one .tsx file
// so Astro sees one client:load component, not two nested islands.

import { RequireAuth } from '@/components/auth/RequireAuth';
import { SubmissionList } from './SubmissionList';

export function SubmissionListPage() {
  return (
    <RequireAuth allowedRoles={['admin', 'developer']}>
      <SubmissionList />
    </RequireAuth>
  );
}
