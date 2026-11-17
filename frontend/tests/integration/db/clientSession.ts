// Test helper: a client signs in with the email link only (the auth hook in
// 20261112130000_reject_client_password_sign_in.sql refuses their password).
// Mints the session the way a real email-link sign-in does: the admin API
// issues a magic link, and verifying its hashed token gives an `otp` session.

import type { SupabaseClient } from '@supabase/supabase-js';

export async function signInByEmailLink(
  supabaseAdmin: SupabaseClient,
  newClient: () => SupabaseClient,
  email: string
): Promise<SupabaseClient> {
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({ type: 'magiclink', email });
  if (error || !data.properties) throw new Error(`Failed to generate a link for test user: ${error?.message}`);

  const client = newClient();
  const { error: verifyError } = await client.auth.verifyOtp({
    type: 'magiclink',
    token_hash: data.properties.hashed_token,
  });
  if (verifyError) throw new Error(`Failed to sign in test user by link: ${verifyError.message}`);
  return client;
}
