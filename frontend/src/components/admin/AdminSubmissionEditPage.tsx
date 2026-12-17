// Single-island composition: RequireAuth + AdminSubmissionEdit so Astro sees
// one client:load component.
import { RequireAuth } from '@/components/auth/RequireAuth';
import { AdminSubmissionEdit, type EditableSubmissionMeta } from './AdminSubmissionEdit';

export function AdminSubmissionEditPage({ submission }: { submission: EditableSubmissionMeta }) {
  return (
    <RequireAuth allowedRoles={['admin', 'developer']}>
      <AdminSubmissionEdit submission={submission} />
    </RequireAuth>
  );
}
