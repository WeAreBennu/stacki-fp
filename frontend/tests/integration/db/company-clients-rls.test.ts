// Integration tests for 20261120120000_company_clients.sql (#199): the main
// contact must belong to the company and is cleared when they leave it;
// build_sheets.company_id is set from the submitter at insert and never
// changes, so moving a user keeps their past submissions where they were;
// company_members() is for the service role only; the new columns follow the
// row policies (a client reads their own) and a client writes neither.
// Requires the local docker-compose stack.

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient } from '@supabase/supabase-js';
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
const anonClient = () => createClient(SUPABASE_URL, ANON_KEY, NO_SESSION_PERSISTENCE);

const stamp = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const companies = { a: { id: '', name: `Clients A ${stamp}` }, b: { id: '', name: `Clients B ${stamp}` } };
const users = {
  alice: { id: '', email: `cc-alice-${stamp}@example.com`, company: 'a' as const },
  bob: { id: '', email: `cc-bob-${stamp}@example.com`, company: 'b' as const },
};
const sheetIds: string[] = [];

const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const mainContactOf = async (companyId: string) =>
  (await supabaseAdmin.from('companies').select('main_contact_id').eq('id', companyId).single()).data?.main_contact_id;
const sheetCompany = async (id: string) =>
  (await supabaseAdmin.from('build_sheets').select('company_id').eq('id', id).single()).data?.company_id;
const moveUser = (userId: string, companyId: string | null) =>
  supabaseAdmin.from('profiles').update({ company_id: companyId }).eq('id', userId);

async function insertSheet(userId: string): Promise<string> {
  const { data, error } = await supabaseAdmin
    .from('build_sheets')
    .insert({ user_id: userId, form_data: {}, status: 'submitted' })
    .select('id')
    .single();
  if (error || !data) throw new Error(`insert sheet: ${error?.message}`);
  sheetIds.push(data.id);
  return data.id;
}

beforeAll(async () => {
  for (const company of Object.values(companies)) {
    const { data, error } = await supabaseAdmin.from('companies').insert({ name: company.name, slug: slugOf(company.name) }).select('id').single();
    if (error || !data) throw new Error(`create ${company.name}: ${error?.message}`);
    company.id = data.id;
  }
  for (const user of Object.values(users)) {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({ email: user.email, email_confirm: true });
    if (error || !data.user) throw new Error(`create ${user.email}: ${error?.message}`);
    user.id = data.user.id;
    await supabaseAdmin.from('profiles').insert({ id: user.id, email: user.email, role: 'client', is_active: true, company_id: companies[user.company].id });
  }
});

afterAll(async () => {
  await supabaseAdmin.from('companies').update({ main_contact_id: null }).in('id', [companies.a.id, companies.b.id]);
  for (const id of sheetIds) await supabaseAdmin.from('build_sheets').delete().eq('id', id);
  for (const { id } of Object.values(users)) {
    if (!id) continue;
    await supabaseAdmin.from('profiles').delete().eq('id', id);
    await supabaseAdmin.auth.admin.deleteUser(id);
  }
  for (const { id } of Object.values(companies)) if (id) await supabaseAdmin.from('companies').delete().eq('id', id);
});

describe('company main contact', () => {
  it('must be a user of the company', async () => {
    const { error } = await supabaseAdmin.from('companies').update({ main_contact_id: users.bob.id }).eq('id', companies.a.id);
    expect(error?.code).toBe('23514');
    expect(await mainContactOf(companies.a.id)).toBeNull();
  });

  it('is cleared when the main contact leaves the company, and not before', async () => {
    const { error } = await supabaseAdmin.from('companies').update({ main_contact_id: users.alice.id }).eq('id', companies.a.id);
    expect(error).toBeNull();
    await supabaseAdmin.from('profiles').update({ first_name: 'Alice' }).eq('id', users.alice.id);
    expect(await mainContactOf(companies.a.id)).toBe(users.alice.id);
    await moveUser(users.alice.id, null);
    expect(await mainContactOf(companies.a.id)).toBeNull();
    await moveUser(users.alice.id, companies.a.id);
  });

  it('a client cannot set their company main contact', async () => {
    const client = await signInByEmailLink(supabaseAdmin, anonClient, users.alice.email);
    await client.from('companies').update({ main_contact_id: users.alice.id }).eq('id', companies.a.id);
    expect(await mainContactOf(companies.a.id)).toBeNull();
  });
});

describe('build_sheets.company_id', () => {
  it('is the submitter company at insert and stays there when the submitter moves', async () => {
    const id = await insertSheet(users.bob.id);
    expect(await sheetCompany(id)).toBe(companies.b.id);
    expect((await moveUser(users.bob.id, companies.a.id)).error).toBeNull();
    expect(await sheetCompany(id)).toBe(companies.b.id);
    expect(await sheetCompany(await insertSheet(users.bob.id))).toBe(companies.a.id);
    await moveUser(users.bob.id, companies.b.id);
  });

  it('cannot be changed afterwards, not even by the service role', async () => {
    const id = await insertSheet(users.bob.id);
    const { error } = await supabaseAdmin.from('build_sheets').update({ company_id: companies.a.id }).eq('id', id);
    expect(error?.code).toBe('42501');
    expect(await sheetCompany(id)).toBe(companies.b.id);
  });

  it('a client reads it on their own submissions only, and cannot write it', async () => {
    const own = await insertSheet(users.alice.id);
    const client = await signInByEmailLink(supabaseAdmin, anonClient, users.alice.email);
    const { data } = await client.from('build_sheets').select('id, company_id').in('id', sheetIds);
    expect(data).toEqual([{ id: own, company_id: companies.a.id }]);
    await client.from('build_sheets').update({ company_id: companies.b.id }).eq('id', own);
    expect(await sheetCompany(own)).toBe(companies.a.id);
  });

  it('keeps a company with submissions from being deleted', async () => {
    const { error } = await supabaseAdmin.from('companies').delete().eq('id', companies.b.id);
    expect(error?.code).toBe('23503');
  });
});

describe('company_members()', () => {
  it('lists the company users with their last sign-in for the service role', async () => {
    const { data, error } = await supabaseAdmin.rpc('company_members', { target_company: companies.a.id });
    expect(error).toBeNull();
    expect(data).toEqual([expect.objectContaining({ id: users.alice.id, email: users.alice.email, role: 'client', is_active: true })]);
    expect(data?.[0]).toHaveProperty('last_sign_in_at');
  });

  it('is refused to a signed-in client and to anonymous callers', async () => {
    const client = await signInByEmailLink(supabaseAdmin, anonClient, users.alice.email);
    expect((await client.rpc('company_members', { target_company: companies.a.id })).error).not.toBeNull();
    expect((await anonClient().rpc('company_members', { target_company: companies.a.id })).error).not.toBeNull();
  });
});
