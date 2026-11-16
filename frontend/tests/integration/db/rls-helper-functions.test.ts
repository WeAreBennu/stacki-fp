// Integration tests for 20261116140000_pin_rls_helper_functions.sql: the RLS
// helpers answer only about the caller, so nobody can look up another
// user's role or active status over RPC.
// Requires a live local Supabase (docker-compose up -d).

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { signInByEmailLink } from './clientSession';

const SUPABASE_URL = 'http://localhost:8000';
const ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SERVICE_ROLE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const NO_SESSION_PERSISTENCE = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, NO_SESSION_PERSISTENCE);
const anonClient = () => createClient(SUPABASE_URL, ANON_KEY, NO_SESSION_PERSISTENCE);

type TestUser = { id: string; client: SupabaseClient };

async function createUser(role: 'client' | 'admin'): Promise<TestUser> {
  const email = `rls-helper-${role}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (error || !data.user) throw new Error(`Failed to create test user: ${error?.message}`);
  const { error: profileError } = await admin
    .from('profiles')
    .insert({ id: data.user.id, email, role, is_active: true });
  if (profileError) throw new Error(`Failed to create test profile: ${profileError.message}`);
  const client = await signInByEmailLink(admin, anonClient, email);
  return { id: data.user.id, client };
}

async function rpc(client: SupabaseClient, fn: 'get_user_role' | 'is_active_user', userId: string) {
  const { data, error } = await client.rpc(fn, { user_uuid: userId });
  if (error) throw new Error(`${fn} failed: ${error.message}`);
  return data;
}

describe('RLS helper functions answer only about the caller', () => {
  let client: TestUser;
  let staff: TestUser;

  beforeAll(async () => {
    client = await createUser('client');
    staff = await createUser('admin');
  });

  afterAll(async () => {
    for (const user of [client, staff]) {
      if (!user) continue;
      await admin.from('profiles').delete().eq('id', user.id);
      await admin.auth.admin.deleteUser(user.id);
    }
  });

  it('tells a signed-in user their own role and status', async () => {
    expect(await rpc(client.client, 'get_user_role', client.id)).toBe('client');
    expect(await rpc(client.client, 'is_active_user', client.id)).toBe(true);
  });

  it("does not reveal another user's role or status to a signed-in user", async () => {
    expect(await rpc(client.client, 'get_user_role', staff.id)).toBeNull();
    expect(await rpc(client.client, 'is_active_user', staff.id)).toBe(false);
  });

  it('does not reveal any role or status to a signed-out caller', async () => {
    expect(await rpc(anonClient(), 'get_user_role', staff.id)).toBeNull();
    expect(await rpc(anonClient(), 'is_active_user', staff.id)).toBe(false);
  });

  it('keeps staff policies working: an admin still reads every profile', async () => {
    const { data, error } = await staff.client.from('profiles').select('id').in('id', [client.id, staff.id]);
    expect(error).toBeNull();
    expect(data?.map((row) => row.id).sort()).toEqual([client.id, staff.id].sort());
  });
});
