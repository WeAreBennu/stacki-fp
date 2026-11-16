// Integration tests for 20261112130000_reject_client_password_sign_in.sql:
// the Custom Access Token hook refuses a client's password sign-in and
// refresh, while staff and email-link clients are unaffected.
// Requires a live local Supabase with the hook enabled
// (docker compose up: GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_* in docker-compose.yml).

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { signInByEmailLink } from './clientSession';

const SUPABASE_URL = 'http://localhost:8000';
const ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SERVICE_ROLE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

// See rls-active-user.test.ts: without this every client shares one session.
const NO_SESSION_PERSISTENCE = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};
const newClient = () => createClient(SUPABASE_URL, ANON_KEY, NO_SESSION_PERSISTENCE);
const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, NO_SESSION_PERSISTENCE);

const PASSWORD = 'TestPassword123!';
const stamp = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const users: Record<'client' | 'admin' | 'developer' | 'noProfile', { id: string; email: string }> = {
  client: { id: '', email: `hook-client-${stamp}@example.com` },
  admin: { id: '', email: `hook-admin-${stamp}@example.com` },
  developer: { id: '', email: `hook-dev-${stamp}@example.com` },
  noProfile: { id: '', email: `hook-none-${stamp}@example.com` },
};

async function createUser(key: keyof typeof users, role: 'client' | 'admin' | 'developer' | null) {
  const { email } = users[key];
  const { data, error } = await supabaseAdmin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error || !data.user) throw new Error(`Failed to create ${key}: ${error?.message}`);
  users[key].id = data.user.id;
  if (!role) return;
  const { error: profileError } = await supabaseAdmin
    .from('profiles')
    .insert({ id: data.user.id, email, role, is_active: true });
  if (profileError) throw new Error(`Failed to create ${key} profile: ${profileError.message}`);
}

describe('Auth hook: clients sign in with the email link only', () => {
  beforeAll(async () => {
    await createUser('client', 'client');
    await createUser('admin', 'admin');
    await createUser('developer', 'developer');
    await createUser('noProfile', null);
  });

  afterAll(async () => {
    for (const { id } of Object.values(users)) {
      if (!id) continue;
      await supabaseAdmin.from('profiles').delete().eq('id', id);
      await supabaseAdmin.auth.admin.deleteUser(id);
    }
  });

  it('refuses a password sign-in for a client', async () => {
    const { data, error } = await newClient().auth.signInWithPassword({ email: users.client.email, password: PASSWORD });

    expect(error).not.toBeNull();
    expect(data.session).toBeNull();
  });

  it('lets a client sign in with the email link, and refresh that session', async () => {
    const client = await signInByEmailLink(supabaseAdmin, newClient, users.client.email);

    const { data, error } = await client.auth.refreshSession();
    expect(error).toBeNull();
    expect(data.session).not.toBeNull();
  });

  it.each(['admin', 'developer'] as const)('still lets %s sign in with a password', async (key) => {
    const { data, error } = await newClient().auth.signInWithPassword({ email: users[key].email, password: PASSWORD });

    expect(error).toBeNull();
    expect(data.session).not.toBeNull();
  });

  // 20261116120000_reject_sign_in_without_profile.sql
  it('refuses any sign-in for a user without a profile row', async () => {
    const { data, error } = await newClient().auth.signInWithPassword({ email: users.noProfile.email, password: PASSWORD });

    expect(error).not.toBeNull();
    expect(data.session).toBeNull();
    await expect(signInByEmailLink(supabaseAdmin, newClient, users.noProfile.email)).rejects.toThrow();
  });

  it('refuses a refresh when a password session belongs to an account that has since become a client', async () => {
    const { data } = await newClient().auth.signInWithPassword({ email: users.developer.email, password: PASSWORD });
    const client = newClient();
    await client.auth.setSession({
      access_token: data.session!.access_token,
      refresh_token: data.session!.refresh_token,
    });
    await supabaseAdmin.from('profiles').update({ role: 'client' }).eq('id', users.developer.id);

    const { data: refreshed, error } = await client.auth.refreshSession();

    expect(error).not.toBeNull();
    expect(refreshed.session).toBeNull();
    await supabaseAdmin.from('profiles').update({ role: 'developer' }).eq('id', users.developer.id);
  });

  it('is not callable by the public API roles', async () => {
    const { error } = await newClient().rpc('reject_client_password_sign_in', { event: {} });

    expect(error).not.toBeNull();
  });
});
