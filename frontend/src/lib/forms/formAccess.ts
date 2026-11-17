// Who may open and fill a form_schemas row, decided by role alone.
// Staff (admin, developer) reach every row; a client reaches only the
// build sheet flow. Mirrors the form_schemas_select_active RLS policy.
import type { FormKind } from '@/lib/forms/types';
import type { UserRole } from '@/lib/users/types';

// A row without a kind is an ordinary form (see toFormSchema).
export function canFillForm(role: UserRole, kind: FormKind = 'form'): boolean {
  return role !== 'client' || kind === 'flow';
}

// Null when the role may fill the row, or a 403 Response to return
// immediately otherwise - same shape as requireRole().
export function formAccessError(role: UserRole, kind?: FormKind): Response | null {
  if (canFillForm(role, kind)) return null;

  return new Response(JSON.stringify({ error: 'You do not have access to this form' }), {
    status: 403,
    headers: { 'Content-Type': 'application/json' },
  });
}
