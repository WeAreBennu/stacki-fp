// Integration tests for issue #88: a client may not write build_sheets
// directly through PostgREST. Submitting goes through the server (service
// role) and submit_form_and_clear_draft, which validate and set the status.
// Requires a live local Supabase (docker-compose up -d db kong rest)

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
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

const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, NO_SESSION_PERSISTENCE);

describe('RLS: clients cannot write build_sheets directly (#88)', () => {
  let userId: string;
  let client: SupabaseClient;
  let draftId: string;

  beforeAll(async () => {
    const email = `rls-writes-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
    const password = 'TestPassword123!';
    const { data, error } = await supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data.user) throw new Error(`Failed to create test user: ${error?.message}`);
    userId = data.user.id;

    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({ id: userId, email, role: 'client', is_active: true });
    if (profileError) throw new Error(`Failed to create test profile: ${profileError.message}`);

    const { data: draft, error: draftError } = await supabaseAdmin
      .from('build_sheets')
      .insert({ user_id: userId, form_data: {}, status: 'draft' })
      .select('id')
      .single();
    if (draftError) throw new Error(`Failed to create test draft: ${draftError.message}`);
    draftId = draft.id;

    // Clients sign in with the email link only (see clientSession.ts).
    client = await signInByEmailLink(
      supabaseAdmin,
      () => createClient(SUPABASE_URL, ANON_KEY, NO_SESSION_PERSISTENCE),
      email
    );
  });

  afterAll(async () => {
    await supabaseAdmin.from('build_sheets').delete().eq('user_id', userId);
    await supabaseAdmin.from('profiles').delete().eq('id', userId);
    await supabaseAdmin.auth.admin.deleteUser(userId);
  });

  it('refuses a direct insert, even of an approved submission', async () => {
    const { error } = await client.from('build_sheets').insert({ user_id: userId, form_data: {}, status: 'approved' });

    expect(error).not.toBeNull();
    const { data } = await supabaseAdmin.from('build_sheets').select('id').eq('user_id', userId).eq('status', 'approved');
    expect(data).toEqual([]);
  });

  it('refuses a direct update of their own draft', async () => {
    await client.from('build_sheets').update({ status: 'approved' }).eq('id', draftId);

    const { data } = await supabaseAdmin.from('build_sheets').select('status').eq('id', draftId).single();
    expect(data?.status).toBe('draft');
  });
});
