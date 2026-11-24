// Integration tests for issue #88: submission_edit_requests RLS.
// A client may create and read only their own requests, only while the
// parent submission is 'submitted'; they can never update or delete one.
// Admin/developer may read and update every request.
// Requires a live local Supabase (docker-compose up -d db kong rest)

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

const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, NO_SESSION_PERSISTENCE);

async function createClientUser(prefix: string) {
  const email = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password: 'TestPassword123!',
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`Failed to create test user: ${error?.message}`);
  await supabaseAdmin.from('profiles').insert({ id: data.user.id, email, role: 'client', is_active: true });
  const client = await signInByEmailLink(
    supabaseAdmin,
    () => createClient(SUPABASE_URL, ANON_KEY, NO_SESSION_PERSISTENCE),
    email
  );
  return { userId: data.user.id, client };
}

describe('RLS: submission_edit_requests (#88)', () => {
  let userA: { userId: string; client: SupabaseClient };
  let userB: { userId: string; client: SupabaseClient };
  let adminUserId: string;
  let adminClient: SupabaseClient;
  let submittedId: string;
  let underReviewId: string;

  beforeAll(async () => {
    userA = await createClientUser('rls-edit-req-a');
    userB = await createClientUser('rls-edit-req-b');

    const adminEmail = `rls-edit-req-admin-${Date.now()}@example.com`;
    const { data: adminData, error: adminError } = await supabaseAdmin.auth.admin.createUser({
      email: adminEmail,
      password: 'TestPassword123!',
      email_confirm: true,
    });
    if (adminError || !adminData.user) throw new Error(`Failed to create admin: ${adminError?.message}`);
    adminUserId = adminData.user.id;
    await supabaseAdmin.from('profiles').insert({ id: adminUserId, email: adminEmail, role: 'admin', is_active: true });
    adminClient = await signInByEmailLink(
      supabaseAdmin,
      () => createClient(SUPABASE_URL, ANON_KEY, NO_SESSION_PERSISTENCE),
      adminEmail
    );

    const { data: submitted, error: submittedError } = await supabaseAdmin
      .from('build_sheets')
      .insert({ user_id: userA.userId, form_data: {}, status: 'submitted' })
      .select('id')
      .single();
    if (submittedError) throw new Error(submittedError.message);
    submittedId = submitted.id;

    const { data: underReview, error: underReviewError } = await supabaseAdmin
      .from('build_sheets')
      .insert({ user_id: userA.userId, form_data: {}, status: 'under_review' })
      .select('id')
      .single();
    if (underReviewError) throw new Error(underReviewError.message);
    underReviewId = underReview.id;
  });

  afterAll(async () => {
    await supabaseAdmin.from('submission_edit_requests').delete().in('submission_id', [submittedId, underReviewId]);
    await supabaseAdmin.from('build_sheets').delete().in('id', [submittedId, underReviewId]);
    for (const { userId } of [userA, userB]) {
      await supabaseAdmin.from('profiles').delete().eq('id', userId);
      await supabaseAdmin.auth.admin.deleteUser(userId);
    }
    await supabaseAdmin.from('profiles').delete().eq('id', adminUserId);
    await supabaseAdmin.auth.admin.deleteUser(adminUserId);
  });

  it('lets a client create a request on their own submitted submission', async () => {
    const { data, error } = await userA.client
      .from('submission_edit_requests')
      .insert({ submission_id: submittedId, requested_by: userA.userId, message: 'Please fix the dicing width' })
      .select()
      .single();

    expect(error).toBeNull();
    expect(data?.status).toBe('pending');
  });

  it('refuses a request once the submission is under_review', async () => {
    const { error } = await userA.client
      .from('submission_edit_requests')
      .insert({ submission_id: underReviewId, requested_by: userA.userId, message: 'Too late' });

    expect(error).not.toBeNull();
  });

  it("refuses a request on another client's submission", async () => {
    const { error } = await userB.client
      .from('submission_edit_requests')
      .insert({ submission_id: submittedId, requested_by: userB.userId, message: 'Not mine' });

    expect(error).not.toBeNull();
  });

  it('refuses requested_by forged as someone else', async () => {
    const { error } = await userA.client
      .from('submission_edit_requests')
      .insert({ submission_id: submittedId, requested_by: userB.userId, message: 'Forged' });

    expect(error).not.toBeNull();
  });

  it('lets a client read their own requests but not another client\'s', async () => {
    const { data: ownData, error: ownError } = await userA.client
      .from('submission_edit_requests')
      .select('*')
      .eq('submission_id', submittedId);
    expect(ownError).toBeNull();
    expect(ownData?.length).toBeGreaterThan(0);

    const { data: otherData } = await userB.client
      .from('submission_edit_requests')
      .select('*')
      .eq('submission_id', submittedId);
    expect(otherData).toEqual([]);
  });

  it('refuses a client updating their own request (e.g. self-approving)', async () => {
    const { data: existing } = await supabaseAdmin
      .from('submission_edit_requests')
      .select('id')
      .eq('submission_id', submittedId)
      .single();

    await userA.client.from('submission_edit_requests').update({ status: 'approved' }).eq('id', existing!.id);

    const { data: unchanged } = await supabaseAdmin
      .from('submission_edit_requests')
      .select('status')
      .eq('id', existing!.id)
      .single();
    expect(unchanged?.status).toBe('pending');
  });

  it('refuses a client deleting their own request', async () => {
    const { data: existing } = await supabaseAdmin
      .from('submission_edit_requests')
      .select('id')
      .eq('submission_id', submittedId)
      .single();

    await userA.client.from('submission_edit_requests').delete().eq('id', existing!.id);

    const { data: stillThere } = await supabaseAdmin
      .from('submission_edit_requests')
      .select('id')
      .eq('id', existing!.id)
      .single();
    expect(stillThere).not.toBeNull();
  });

  it('lets an admin read and resolve any request', async () => {
    const { data: existing, error: readError } = await adminClient
      .from('submission_edit_requests')
      .select('*')
      .eq('submission_id', submittedId)
      .single();
    expect(readError).toBeNull();
    expect(existing).not.toBeNull();

    const { error: updateError } = await adminClient
      .from('submission_edit_requests')
      .update({ status: 'declined', resolved_by: adminUserId, resolution_note: 'Not needed' })
      .eq('id', existing!.id);
    expect(updateError).toBeNull();

    const { data: resolved } = await supabaseAdmin
      .from('submission_edit_requests')
      .select('status, resolved_by')
      .eq('id', existing!.id)
      .single();
    expect(resolved?.status).toBe('declined');
    expect(resolved?.resolved_by).toBe(adminUserId);
  });
});
