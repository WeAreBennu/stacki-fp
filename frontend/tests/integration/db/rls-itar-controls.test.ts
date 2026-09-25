// Integration tests for 20260925120000_itar_controls.sql: US person
// verification, ITAR controlled submissions, and the marking setting.
// Requires a live local Supabase (docker-compose up -d db kong rest auth)

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://localhost:8000';
const ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SERVICE_ROLE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

// See rls-active-user.test.ts: sessions must not persist across clients.
const NO_SESSION = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, NO_SESSION);

async function signedInUser(role: 'client' | 'admin') {
  const email = `itar-${role}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const password = 'TestPassword123!';
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error(`Failed to create test user: ${error?.message}`);
  const { error: profileError } = await admin.from('profiles').insert({ id: data.user.id, email, role, is_active: true });
  if (profileError) throw new Error(`Failed to create test profile: ${profileError.message}`);
  const client = createClient(SUPABASE_URL, ANON_KEY, NO_SESSION);
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw new Error(`Failed to sign in: ${signInError.message}`);
  return { id: data.user.id, client };
}

describe('RLS: ITAR controls', () => {
  let owner: Awaited<ReturnType<typeof signedInUser>>;
  let staff: Awaited<ReturnType<typeof signedInUser>>;
  let submissionId: string;

  beforeAll(async () => {
    owner = await signedInUser('client');
    staff = await signedInUser('admin');
    const { data, error } = await admin
      .from('build_sheets')
      .insert({ user_id: owner.id, form_data: { die: { spec: 'enc:v1:aXY=:Y3Q=' } }, status: 'submitted', itar_controlled: true })
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    submissionId = data.id;
  });

  afterAll(async () => {
    await admin.from('build_sheets').delete().eq('user_id', owner.id);
    for (const user of [owner, staff]) {
      await admin.from('profiles').delete().eq('id', user.id);
      await admin.auth.admin.deleteUser(user.id);
    }
  });

  const staffSees = async () =>
    (await staff.client.from('build_sheets').select('id').eq('id', submissionId).maybeSingle()).data;

  it('hides a controlled submission from staff who are not verified US persons', async () => {
    expect(await staffSees()).toBeNull();
  });

  it('shows it to its submitter', async () => {
    const { data } = await owner.client.from('build_sheets').select('id').eq('id', submissionId).maybeSingle();
    expect(data?.id).toBe(submissionId);
  });

  it('refuses a user setting their own US person flag directly', async () => {
    const { error } = await staff.client.from('profiles').update({ us_person_verified: true }).eq('id', staff.id);
    expect(error?.message).toContain('US person verification can only be changed by an admin');
  });

  it('shows it to staff once an admin verifies them through the server', async () => {
    const { error } = await admin.from('profiles').update({ us_person_verified: true }).eq('id', staff.id);
    expect(error).toBeNull();
    expect((await staffSees())?.id).toBe(submissionId);
  });

  it('never lets a controlled submission become uncontrolled', async () => {
    const { error } = await admin.from('build_sheets').update({ itar_controlled: false }).eq('id', submissionId);
    expect(error?.message).toContain('cannot be uncontrolled');
  });

  it('hides controlled audit entries from unverified staff', async () => {
    await admin.from('profiles').update({ us_person_verified: false }).eq('id', staff.id);
    const { data: entry } = await admin
      .from('audit_log')
      .insert({ user_id: staff.id, action: 'VIEW', resource_type: 'submission', resource_id: submissionId, itar_controlled: true })
      .select('id')
      .single();
    const { data } = await staff.client.from('audit_log').select('id').eq('id', entry!.id).maybeSingle();
    expect(data).toBeNull();
  });

  it('lets signed-in users read the marking but not change it', async () => {
    const { data } = await owner.client.from('app_settings').select('value').eq('key', 'itar_marking').single();
    expect(data?.value).toContain('22 CFR 120-130');
    const { data: changed } = await staff.client.from('app_settings').update({ value: 'x' }).eq('key', 'itar_marking').select();
    expect(changed).toEqual([]);
  });
});
