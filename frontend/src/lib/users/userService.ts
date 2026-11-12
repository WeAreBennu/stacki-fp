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

export async function createUser(input: CreateUserInput): Promise<User> {
  const supabase = createServerClient();

  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: input.email,
    // Clients have no password: they sign in with the email link.
    ...(isStaffRole(input.role) && input.password ? { password: input.password } : {}),
    email_confirm: true,
  });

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
    throw new Error(`Failed to create profile: ${error.message}`);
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
