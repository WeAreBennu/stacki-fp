// User service for admin & permissions system
// Part of Milestone 2: Admin & Permissions

import { createServerClient } from '@/lib/db/supabase';
import { type User, type CreateUserInput, type UpdateUserInput } from './types';
import { usesPassword, type ClientSignInMode } from '@/lib/auth/clientSignInMode';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import { editUser, type EditUserResult } from './editUser';
import { editUserDeps } from './editUserDeps';

// Each user with their company's name and slug (#198), for the user table.
// The embed hint names the FK explicitly: companies.main_contact_id also
// references profiles (#199), so profiles<->companies has two relationships
// and PostgREST can't infer which one "company:companies(...)" means.
export const USER_WITH_COMPANY =
  '*, company:companies!profiles_company_id_fkey(id, name, slug, is_active)';

export async function listUsers(): Promise<User[]> {
  const supabase = createServerClient();

  const { data, error } = await supabase
    .from('profiles')
    .select(USER_WITH_COMPANY)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to list users: ${error.message}`);
  }

  return data as User[];
}

export async function getUser(id: string): Promise<User | null> {
  const supabase = createServerClient();

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(`Failed to get user: ${error.message}`);
  }

  return data as User;
}

type ServiceClient = ReturnType<typeof createServerClient>;

export interface CreateUserOptions {
  mode: ClientSignInMode;
  // Where an invited client's email link may lead (`<SITE_URL>/auth/confirm`).
  inviteRedirectTo: string;
  // The admin creating the account, for the audit log.
  actorId: string;
}

// Anyone who signs in with a password (staff; clients in `password` mode) gets
// the password the admin typed, confirmed, and no email: the admin shares it
// and they must choose their own on first sign-in. In `email_link` mode a
// client gets an invite email instead; its link lands on /auth/confirm.
function createAuthUser(supabase: ServiceClient, input: CreateUserInput, { mode, inviteRedirectTo }: CreateUserOptions) {
  return usesPassword(input.role, mode)
    ? supabase.auth.admin.createUser({
        email: input.email,
        ...(input.password ? { password: input.password } : {}),
        email_confirm: true,
      })
    : supabase.auth.admin.inviteUserByEmail(input.email, { redirectTo: inviteRedirectTo });
}

// Removes an auth user whose profile could not be created, so no sign-in is
// left without a profile. Returns why that failed, or null.
async function removeOrphan(supabase: ServiceClient, id: string): Promise<string | null> {
  const { error } = await supabase.auth.admin.deleteUser(id);
  return error ? error.message : null;
}

export async function createUser(input: CreateUserInput, options: CreateUserOptions): Promise<User> {
  const supabase = createServerClient();

  const { data: authData, error: authError } = await createAuthUser(supabase, input, options);

  if (authError || !authData.user) {
    throw new Error(`Failed to create auth user: ${authError?.message || 'Unknown error'}`);
  }

  const { data, error } = await supabase
    .from('profiles')
    .insert({
      id: authData.user.id,
      email: input.email,
      role: input.role,
      company_id: input.company_id ?? null,
      is_active: true,
      must_change_password: Boolean(input.password) && usesPassword(input.role, options.mode),
    })
    .select()
    .single();

  if (error) {
    const rollbackError = await removeOrphan(supabase, authData.user.id);
    const rollback = rollbackError ? ` (and the auth user could not be removed: ${rollbackError})` : '';
    throw new Error(`Failed to create profile: ${error.message}${rollback}`);
  }

  // Audited, with the company the account joins (#199).
  await createAuditLogEntry({
    user_id: options.actorId,
    action: 'INSERT',
    resource_type: 'user',
    resource_id: authData.user.id,
    old_data: null,
    new_data: { email: input.email, role: input.role, company_id: input.company_id ?? null },
  });

  return data as User;
}

// An admin (actorId) changes a user's details, email or status: see
// ./editUser.ts for the order of writes and the rollback. Audited.
export function updateUser(id: string, input: UpdateUserInput, actorId: string): Promise<EditUserResult> {
  return editUser({ userId: id, actorId, input }, editUserDeps(createServerClient()));
}

// An admin sets a new temporary password for someone: the only recovery path
// without email. They must choose their own on their next sign-in. Every
// session of that user is revoked (refresh tokens), so whoever held the old
// password is cut off; access tokens already issued last until they expire.
// GoTrue's admin password update already signs the user out everywhere; the
// explicit revoke_user_sessions call makes that a guarantee of this code, not
// a GoTrue implementation detail. Audited; the password is never logged.
export async function resetUserPassword(input: { userId: string; password: string; actorId: string }): Promise<void> {
  const supabase = createServerClient();

  const { error: authError } = await supabase.auth.admin.updateUserById(input.userId, { password: input.password });
  if (authError) throw new Error(`Failed to set password: ${authError.message}`);

  const { error: revokeError } = await supabase.rpc('revoke_user_sessions', { target_user_id: input.userId });
  if (revokeError) throw new Error(`Failed to sign out the user's sessions: ${revokeError.message}`);

  const { error } = await supabase.from('profiles').update({ must_change_password: true }).eq('id', input.userId);
  if (error) throw new Error(`Failed to flag password change: ${error.message}`);

  await createAuditLogEntry({
    user_id: input.actorId,
    action: 'UPDATE',
    resource_type: 'user',
    resource_id: input.userId,
    old_data: null,
    new_data: { password_reset: true, must_change_password: true },
  });
}

export function deactivateUser(id: string, actorId: string): Promise<EditUserResult> {
  return updateUser(id, { is_active: false }, actorId);
}

export async function deleteUser(id: string): Promise<void> {
  const supabase = createServerClient();

  const { error: profileError } = await supabase
    .from('profiles')
    .delete()
    .eq('id', id);

  if (profileError) {
    throw new Error(`Failed to delete profile: ${profileError.message}`);
  }

  const { error: authError } = await supabase.auth.admin.deleteUser(id);

  if (authError) {
    throw new Error(`Failed to delete auth user: ${authError.message}`);
  }
}
