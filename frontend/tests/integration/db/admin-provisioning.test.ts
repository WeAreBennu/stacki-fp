// Integration tests: with public signups off (GOTRUE_DISABLE_SIGNUP=true),
// accounts still come only from the admin API, and email links still work.
// Requires the local docker-compose stack with the current env (signups off,
// templates served by mail-templates) and mailhog up.

import { describe, it, expect, afterAll } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { signInMethods } from '@/lib/auth/signInMethods';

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

const stamp = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const email = (label: string) => `prov-${label}-${stamp}@example.com`;
const created: string[] = [];

async function userIdFor(address: string): Promise<string | null> {
  const { data } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  return data.users.find((u) => u.email === address)?.id ?? null;
}

async function addProfile(id: string, address: string, role: 'client' | 'admin') {
  const { error } = await supabaseAdmin.from('profiles').insert({ id, email: address, role, is_active: true });
  if (error) throw new Error(`profile for ${address}: ${error.message}`);
}

afterAll(async () => {
  for (const id of created) {
    await supabaseAdmin.from('profiles').delete().eq('id', id);
    await supabaseAdmin.auth.admin.deleteUser(id);
  }
});

describe('Provisioning with public signups off', () => {
  it('refuses a public signup with the anon key, and creates no user', async () => {
    const address = email('public');
    const { data, error } = await newClient().auth.signUp({ email: address, password: 'TestPassword123!' });

    expect(error?.code).toBe('signup_disabled');
    expect(data.user).toBeNull();
    expect(await userIdFor(address)).toBeNull();
  });

  it('still lets an admin invite a client, and the invite link signs them in by email', async () => {
    const address = email('invite');
    const { data, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(address, {
      redirectTo: 'http://localhost:4321/auth/confirm',
    });
    expect(error).toBeNull();
    created.push(data.user!.id);
    await addProfile(data.user!.id, address, 'client');

    // The same hashed token the invite email carries as {{ .TokenHash }}.
    const { data: link, error: linkError } = await supabaseAdmin.auth.admin.generateLink({ type: 'invite', email: address });
    expect(linkError).toBeNull();
    const { data: verified, error: verifyError } = await newClient().auth.verifyOtp({
      type: 'invite',
      token_hash: link.properties!.hashed_token,
    });

    expect(verifyError).toBeNull();
    // Accepted by the access token hook and by isEmailLinkSession: not a password session.
    const methods = signInMethods(verified.session!.access_token);
    expect(methods.length).toBeGreaterThan(0);
    expect(methods).not.toContain('password');
  });

  it('still lets an admin create staff with a password, who can sign in with it', async () => {
    const address = email('staff');
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: address,
      password: 'TestPassword123!',
      email_confirm: true,
    });
    expect(error).toBeNull();
    created.push(data.user!.id);
    await addProfile(data.user!.id, address, 'admin');

    const { error: signInError } = await newClient().auth.signInWithPassword({ email: address, password: 'TestPassword123!' });
    expect(signInError).toBeNull();
  });

  it('sends a magic link to an existing client', async () => {
    const address = email('magic');
    const { data } = await supabaseAdmin.auth.admin.createUser({ email: address, email_confirm: true });
    created.push(data.user!.id);
    await addProfile(data.user!.id, address, 'client');

    const { error } = await newClient().auth.signInWithOtp({ email: address, options: { shouldCreateUser: false } });

    expect(error).toBeNull();
  });

  it('creates no user for a magic link to an unknown address', async () => {
    const address = email('unknown');
    const { error } = await newClient().auth.signInWithOtp({ email: address, options: { shouldCreateUser: false } });

    expect(error).not.toBeNull();
    expect(await userIdFor(address)).toBeNull();
  });
});
