// Integration tests: what happens to a user's sessions when their password
// changes (src/lib/users/ownPassword.ts, userService.resetUserPassword,
// migration 20261116150000_revoke_user_sessions.sql).
//   - The user sets their own password through their session (PUT /user):
//     that session keeps working, every other one is signed out.
//   - An admin resets it (admin API + revoke_user_sessions): every session
//     is signed out.
// "Signed out" means the refresh token no longer works; access tokens already
// issued last until they expire. Requires the local docker-compose stack.

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://localhost:8000';
const ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SERVICE_ROLE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const NO_SESSION_PERSISTENCE = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};
const newClient = () => createClient(SUPABASE_URL, ANON_KEY, NO_SESSION_PERSISTENCE);
const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, NO_SESSION_PERSISTENCE);

const email = `pw-sessions-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
let userId = '';
let password = 'First!Password#1';

async function signedIn(): Promise<SupabaseClient> {
  const client = newClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`sign-in failed: ${error.message}`);
  return client;
}

async function refreshWorks(client: SupabaseClient): Promise<boolean> {
  const { error } = await client.auth.refreshSession();
  return error === null;
}

beforeAll(async () => {
  const { data, error } = await supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error(`create user: ${error?.message}`);
  userId = data.user.id;
  const { error: profileError } = await supabaseAdmin
    .from('profiles')
    .insert({ id: userId, email, role: 'admin', is_active: true });
  if (profileError) throw new Error(`create profile: ${profileError.message}`);
});

afterAll(async () => {
  await supabaseAdmin.from('profiles').delete().eq('id', userId);
  await supabaseAdmin.auth.admin.deleteUser(userId);
});

describe.sequential('Sessions after a password change', () => {
  it('own change through the current session keeps it and signs out the others', async () => {
    const current = await signedIn();
    const other = await signedIn();
    const { data: session } = await current.auth.getSession();

    // What ownPasswordDeps.setPassword does.
    const next = 'Second!Password#2';
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: 'PUT',
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${session.session!.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: next }),
    });
    expect(res.ok).toBe(true);
    password = next;

    expect(await refreshWorks(current)).toBe(true);
    expect(await refreshWorks(other)).toBe(false);
  });

  it('GoTrue refuses the same password through PUT /user (same_password)', async () => {
    const current = await signedIn();
    const { data: session } = await current.auth.getSession();
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: 'PUT',
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${session.session!.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    expect(res.status).toBe(422);
    expect((await res.json()).error_code).toBe('same_password');
  });

  it('an admin reset signs out every session of that user', async () => {
    const one = await signedIn();
    const two = await signedIn();

    // What userService.resetUserPassword does.
    const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password: 'Reset!Password#3' });
    expect(error).toBeNull();
    const { data: revoked, error: revokeError } = await supabaseAdmin.rpc('revoke_user_sessions', { target_user_id: userId });
    expect(revokeError).toBeNull();
    expect(typeof revoked).toBe('number');
    password = 'Reset!Password#3';

    expect(await refreshWorks(one)).toBe(false);
    expect(await refreshWorks(two)).toBe(false);
  });

  it('revoke_user_sessions is not callable by the public API roles', async () => {
    const { error } = await newClient().rpc('revoke_user_sessions', { target_user_id: userId });
    expect(error).not.toBeNull();
    const user = await signedIn();
    const { error: authedError } = await user.rpc('revoke_user_sessions', { target_user_id: userId });
    expect(authedError).not.toBeNull();
  });
});
