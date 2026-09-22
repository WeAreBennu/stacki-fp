// Form access permissions
// Which client users may view/fill a given form_schemas row.
// admin/developer always have full access (enforced in the API routes and
// in RLS via get_user_role) - this table only gates the 'client' role.

import { createServerClient } from '@/lib/db/supabase';
import type { AuthorizedUser } from '@/lib/auth/requireRole';

const supabase = createServerClient();

export interface FormPermission {
  id: string;
  form_id: string;
  user_id: string;
  granted_by: string | null;
  created_at: string;
}

export async function listFormPermissions(formId: string): Promise<FormPermission[]> {
  const { data, error } = await supabase.from('form_permissions').select('*').eq('form_id', formId);

  if (error) {
    throw new Error(error.message);
  }

  return data as FormPermission[];
}

export async function grantFormAccess(
  formId: string,
  userId: string,
  grantedBy: string
): Promise<FormPermission> {
  const { data, error } = await supabase
    .from('form_permissions')
    .upsert(
      { form_id: formId, user_id: userId, granted_by: grantedBy },
      { onConflict: 'form_id,user_id' }
    )
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as FormPermission;
}

export async function revokeFormAccess(formId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('form_permissions')
    .delete()
    .eq('form_id', formId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function hasFormAccess(formId: string, userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('form_permissions')
    .select('id')
    .eq('form_id', formId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return !!data;
}

export async function listAccessibleFormIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase.from('form_permissions').select('form_id').eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }

  return (data as { form_id: string }[]).map(row => row.form_id);
}

// admin/developer always pass (unrestricted, matches their get_user_role-
// based RLS bypass); a client needs an explicit form_permissions grant.
// Returns null when access is allowed, or a 403 Response to return
// immediately otherwise - same shape as requireRole().
export async function ensureFormAccess(
  formId: string,
  user: AuthorizedUser
): Promise<Response | null> {
  if (user.role !== 'client') {
    return null;
  }

  if (await hasFormAccess(formId, user.id)) {
    return null;
  }

  return new Response(JSON.stringify({ error: 'You do not have access to this form' }), {
    status: 403,
    headers: { 'Content-Type': 'application/json' },
  });
}
