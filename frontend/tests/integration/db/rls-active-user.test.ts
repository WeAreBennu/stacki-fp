// Integration tests for the RLS fix in 20260921120000_enforce_active_user_rls.sql
// Requires a live local Supabase (docker-compose up -d db kong rest)

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://localhost:8000';
const ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SERVICE_ROLE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

// vitest.config.ts sets environment: 'happy-dom' globally (needed for React
// component tests), which gives every test file a real window/localStorage.
// supabase-js persists sessions there by default, and every createClient()
// call here points at the same SUPABASE_URL, so without persistSession:
// false they'd all derive the same storage key - a real user's session from
// one signInWithPassword call would silently leak into (and override) the
// service-role client's auth state on later requests.
const NO_SESSION_PERSISTENCE = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};

const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, NO_SESSION_PERSISTENCE);

async function createSignedInTestUser() {
  const email = `rls-test-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const password = 'TestPassword123!';

  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (authError || !authData.user) {
    throw new Error(`Failed to create test user: ${authError?.message}`);
  }

  const { error: profileError } = await supabaseAdmin.from('profiles').insert({
    id: authData.user.id,
    email,
    role: 'client',
    is_active: true,
  });
  if (profileError) {
    throw new Error(`Failed to create test profile: ${profileError.message}`);
  }

  const client = createClient(SUPABASE_URL, ANON_KEY, NO_SESSION_PERSISTENCE);
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) {
    throw new Error(`Failed to sign in test user: ${signInError.message}`);
  }

  return { userId: authData.user.id, client };
}

describe('RLS: deactivated users lose direct database access', () => {
  let testUser: Awaited<ReturnType<typeof createSignedInTestUser>>;
  let userId: string;
  let userClient: typeof testUser.client;

  beforeAll(async () => {
    testUser = await createSignedInTestUser();
    userId = testUser.userId;
    userClient = testUser.client;
  });

  afterAll(async () => {
    await supabaseAdmin.from('profiles').delete().eq('id', userId);
    await supabaseAdmin.auth.admin.deleteUser(userId);
  });

  it('lets an active user read their own profile', async () => {
    const { data, error } = await userClient.from('profiles').select('*').eq('id', userId).single();

    expect(error).toBeNull();
    expect(data?.id).toBe(userId);
  });

  it('blocks a deactivated user from reading their own profile', async () => {
    await supabaseAdmin.from('profiles').update({ is_active: false }).eq('id', userId);

    // RLS filters the row out rather than erroring - maybeSingle avoids a
    // thrown "no rows" error and lets us assert on the (absent) data.
    const { data } = await userClient.from('profiles').select('*').eq('id', userId).maybeSingle();

    expect(data).toBeNull();

    await supabaseAdmin.from('profiles').update({ is_active: true }).eq('id', userId);
  });

  it('blocks a deactivated user from inserting a build sheet', async () => {
    await supabaseAdmin.from('profiles').update({ is_active: false }).eq('id', userId);

    const { error } = await userClient.from('build_sheets').insert({
      user_id: userId,
      form_id: 'test-form',
      form_data: { test: 'data' },
      status: 'draft',
    });

    expect(error).not.toBeNull();

    await supabaseAdmin.from('profiles').update({ is_active: true }).eq('id', userId);
  });

  it('allows an active user to insert their own build sheet', async () => {
    const { error, data } = await userClient
      .from('build_sheets')
      .insert({
        user_id: userId,
        form_id: 'test-form',
        form_data: { test: 'data' },
        status: 'draft',
      })
      .select()
      .single();

    expect(error).toBeNull();

    if (data?.id) {
      await supabaseAdmin.from('build_sheets').delete().eq('id', data.id);
    }
  });
});

describe('RLS: audit_log insert cannot be forged', () => {
  let testUser: Awaited<ReturnType<typeof createSignedInTestUser>>;
  let userId: string;
  let userClient: typeof testUser.client;

  beforeAll(async () => {
    testUser = await createSignedInTestUser();
    userId = testUser.userId;
    userClient = testUser.client;
  });

  afterAll(async () => {
    await supabaseAdmin.from('audit_log').delete().eq('user_id', userId);
    await supabaseAdmin.from('profiles').delete().eq('id', userId);
    await supabaseAdmin.auth.admin.deleteUser(userId);
  });

  it('allows inserting an audit_log row attributed to yourself', async () => {
    const { error } = await userClient.from('audit_log').insert({
      user_id: userId,
      action: 'INSERT',
      resource_type: 'build_sheets',
      resource_id: '00000000-0000-0000-0000-000000000001',
    });

    expect(error).toBeNull();
  });

  it('blocks inserting an audit_log row claiming to be a different user', async () => {
    const { error } = await userClient.from('audit_log').insert({
      user_id: '00000000-0000-0000-0000-000000000099',
      action: 'INSERT',
      resource_type: 'build_sheets',
      resource_id: '00000000-0000-0000-0000-000000000001',
    });

    expect(error).not.toBeNull();
  });
});
