// Integration test for issue #88: a client reading their own submitted
// build_sheets row directly (not through build_sheets_customer_view) must
// never see review_notes or reviewed_by. RLS is row-level only, so the
// _select_own policy on the base table lets a client's own JWT select every
// column unless column privileges also restrict it.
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

describe('RLS: clients cannot read review_notes or reviewed_by (#88)', () => {
  let userId: string;
  let reviewerId: string;
  let client: SupabaseClient;
  let submissionId: string;

  beforeAll(async () => {
    const email = `rls-review-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: 'TestPassword123!',
      email_confirm: true,
    });
    if (error || !data.user) throw new Error(`Failed to create test user: ${error?.message}`);
    userId = data.user.id;

    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({ id: userId, email, role: 'client', is_active: true });
    if (profileError) throw new Error(`Failed to create test profile: ${profileError.message}`);

    const reviewerEmail = `rls-reviewer-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
    const { data: reviewerData, error: reviewerError } = await supabaseAdmin.auth.admin.createUser({
      email: reviewerEmail,
      password: 'TestPassword123!',
      email_confirm: true,
    });
    if (reviewerError || !reviewerData.user) throw new Error(`Failed to create reviewer: ${reviewerError?.message}`);
    reviewerId = reviewerData.user.id;
    await supabaseAdmin
      .from('profiles')
      .insert({ id: reviewerId, email: reviewerEmail, role: 'admin', is_active: true });

    const { data: submission, error: submissionError } = await supabaseAdmin
      .from('build_sheets')
      .insert({
        user_id: userId,
        form_data: {},
        status: 'under_review',
        review_notes: 'internal only',
        reviewed_by: reviewerId,
      })
      .select('id')
      .single();
    if (submissionError) throw new Error(`Failed to create test submission: ${submissionError.message}`);
    submissionId = submission.id;

    client = await signInByEmailLink(
      supabaseAdmin,
      () => createClient(SUPABASE_URL, ANON_KEY, NO_SESSION_PERSISTENCE),
      email
    );
  });

  afterAll(async () => {
    await supabaseAdmin.from('build_sheets').delete().eq('user_id', userId);
    await supabaseAdmin.from('profiles').delete().eq('id', userId);
    await supabaseAdmin.from('profiles').delete().eq('id', reviewerId);
    await supabaseAdmin.auth.admin.deleteUser(userId);
    await supabaseAdmin.auth.admin.deleteUser(reviewerId);
  });

  it('refuses to select review_notes and reviewed_by directly from build_sheets', async () => {
    const { data, error } = await client
      .from('build_sheets')
      .select('id, review_notes, reviewed_by')
      .eq('id', submissionId)
      .single();

    expect(data).toBeNull();
    expect(error).not.toBeNull();
  });

  it('refuses select(*) outright, since Postgres checks table-level privilege for *', async () => {
    // SELECT * needs table-level SELECT, not just per-column grants, so this
    // denial is a side effect of the column-level fix rather than its goal
    // (no app code selects '*' on build_sheets with a client/staff JWT - see
    // the migration comment). Still worth asserting: it proves there is no
    // table-level SELECT left to fall back on.
    const { data, error } = await client.from('build_sheets').select('*').eq('id', submissionId).single();

    expect(data).toBeNull();
    expect(error).not.toBeNull();
  });

  it('returns the row through an explicit column select, without the restricted ones', async () => {
    const { data, error } = await client
      .from('build_sheets')
      .select('id, status, form_data')
      .eq('id', submissionId)
      .single();

    expect(error).toBeNull();
    expect(data).not.toBeNull();
    expect(data).not.toHaveProperty('review_notes');
    expect(data).not.toHaveProperty('reviewed_by');
  });

  it('reads the same row through build_sheets_customer_view with no restricted columns', async () => {
    const { data, error } = await client
      .from('build_sheets_customer_view')
      .select('*')
      .eq('id', submissionId)
      .single();

    expect(error).toBeNull();
    expect(data).not.toBeNull();
    expect(data).not.toHaveProperty('review_notes');
    expect(data).not.toHaveProperty('reviewed_by');
  });
});
