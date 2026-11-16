// User service for admin & permissions system
// Part of Milestone 2: Admin & Permissions

import { createServerClient } from '@/lib/db/supabase';
import { isStaffRole, type User, type CreateUserInput, type UpdateUserInput } from './types';

export async function listUsers(): Promise<User[]> {
  const supabase = createServerClient();

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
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
  // Where an invited client's email link may lead (`<SITE_URL>/auth/confirm`).
  inviteRedirectTo: string;
}

// Staff get the password the admin chose and no email. A client gets an
// invite email: its link lands on /auth/confirm, then the account page.
function createAuthUser(supabase: ServiceClient, input: CreateUserInput, { inviteRedirectTo }: CreateUserOptions) {
  return isStaffRole(input.role)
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
      company_name: input.company_name || null,
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    const rollbackError = await removeOrphan(supabase, authData.user.id);
    const rollback = rollbackError ? ` (and the auth user could not be removed: ${rollbackError})` : '';
    throw new Error(`Failed to create profile: ${error.message}${rollback}`);
  }

  return data as User;
}

export async function updateUser(id: string, input: UpdateUserInput): Promise<User> {
  const supabase = createServerClient();

  const { data, error } = await supabase
    .from('profiles')
    .update(input)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update user: ${error.message}`);
  }

  return data as User;
}

export async function deactivateUser(id: string): Promise<User> {
  return updateUser(id, { is_active: false });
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
