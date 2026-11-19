// The I/O behind "forgot your password?" (./forgotPassword.ts): who the
// address belongs to, and asking GoTrue to send the recovery email.

import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@/lib/db/supabase';
import type { ResetAccount } from './forgotPassword';

export async function findResetAccount(email: string): Promise<ResetAccount | null> {
  const { data, error } = await createServerClient().from('profiles').select('role, is_active').eq('email', email).maybeSingle();
  if (error) throw new Error(`Failed to look up the account: ${error.message}`);
  return data as ResetAccount | null;
}

// A throwaway anon client: nothing is stored, no session exists here.
// `redirectTo` must be on GoTrue's allow-list (`<SITE_URL>/auth/confirm`).
export async function sendPasswordResetEmail(email: string, redirectTo: string): Promise<void> {
  const client = createClient(import.meta.env.PUBLIC_SUPABASE_URL, import.meta.env.PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
  if (!error) return;
  const status = error.status ? `${error.status} ` : '';
  throw new Error(`Reset email refused: ${error.code ? `${status}${error.code}` : error.message}`);
}
