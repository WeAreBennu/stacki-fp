// Integration tests for 20261119140000_companies.sql (#198): staff read every
// company, only admins write, and a client reads only their own company. A
// client can neither change another company nor move themselves into one.
// Requires the local docker-compose stack.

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
const anonClient = () => createClient(SUPABASE_URL, ANON_KEY, NO_SESSION_PERSISTENCE);

const PASSWORD = 'TestPassword123!';
const stamp = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const companies = { own: { id: '', name: `Own Co ${stamp}` }, other: { id: '', name: `Other Co ${stamp}` } };
const users = {
  admin: { id: '', email: `co-admin-${stamp}@example.com`, role: 'admin', company: null as string | null },
  developer: { id: '', email: `co-dev-${stamp}@example.com`, role: 'developer', company: null as string | null },
  client: { id: '', email: `co-client-${stamp}@example.com`, role: 'client', company: 'own' as string | null },
};

async function signIn(email: string): Promise<SupabaseClient> {
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw new Error(`sign-in ${email}: ${error.message}`);
  return client;
}

const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const companyName = async (id: string) => (await supabaseAdmin.from('companies').select('name').eq('id', id).single()).data?.name;
const companyIdOf = async (userId: string) =>
  (await supabaseAdmin.from('profiles').select('company_id').eq('id', userId).single()).data?.company_id;

beforeAll(async () => {
  for (const company of Object.values(companies)) {
    const { data, error } = await supabaseAdmin.from('companies').insert({ name: company.name, slug: slugOf(company.name) }).select('id').single();
    if (error || !data) throw new Error(`create ${company.name}: ${error?.message}`);
    company.id = data.id;
  }
  for (const user of Object.values(users)) {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({ email: user.email, password: PASSWORD, email_confirm: true });
    if (error || !data.user) throw new Error(`create ${user.email}: ${error?.message}`);
    user.id = data.user.id;
    const companyId = user.company ? companies[user.company as keyof typeof companies].id : null;
    await supabaseAdmin.from('profiles').insert({ id: user.id, email: user.email, role: user.role, is_active: true, company_id: companyId });
  }
});

afterAll(async () => {
  for (const { id } of Object.values(users)) {
    if (!id) continue;
    await supabaseAdmin.from('profiles').delete().eq('id', id);
    await supabaseAdmin.auth.admin.deleteUser(id);
  }
  for (const { id } of Object.values(companies)) if (id) await supabaseAdmin.from('companies').delete().eq('id', id);
});

describe('companies RLS', () => {
  it('a client reads only their own company', async () => {
    const client = await signInByEmailLink(supabaseAdmin, anonClient, users.client.email);
    const { data } = await client.from('companies').select('id').in('id', [companies.own.id, companies.other.id]);
    expect(data?.map((row) => row.id)).toEqual([companies.own.id]);
  });

  it('a client cannot change, add or delete a company', async () => {
    const client = await signInByEmailLink(supabaseAdmin, anonClient, users.client.email);
    await client.from('companies').update({ name: 'hijacked' }).eq('id', companies.other.id);
    await client.from('companies').update({ name: 'hijacked' }).eq('id', companies.own.id);
    expect(await companyName(companies.other.id)).toBe(companies.other.name);
    expect(await companyName(companies.own.id)).toBe(companies.own.name);
    const { error } = await client.from('companies').insert({ name: `Mine ${stamp}`, slug: `mine-${stamp}` });
    expect(error).not.toBeNull();
    await client.from('companies').delete().eq('id', companies.own.id);
    expect(await companyName(companies.own.id)).toBe(companies.own.name);
  });

  it('a client cannot set their own company_id', async () => {
    const client = await signInByEmailLink(supabaseAdmin, anonClient, users.client.email);
    const { error } = await client.from('profiles').update({ company_id: companies.other.id }).eq('id', users.client.id);
    expect(error).not.toBeNull();
    expect(await companyIdOf(users.client.id)).toBe(companies.own.id);
  });

  it('a developer reads every company but cannot change one', async () => {
    const dev = await signIn(users.developer.email);
    const { data } = await dev.from('companies').select('id').in('id', [companies.own.id, companies.other.id]);
    expect(data).toHaveLength(2);
    await dev.from('companies').update({ name: 'dev was here' }).eq('id', companies.other.id);
    expect(await companyName(companies.other.id)).toBe(companies.other.name);
  });

  it('an admin changes a company and moves a user to another one', async () => {
    const admin = await signIn(users.admin.email);
    const renamed = `${companies.other.name} Ltd`;
    await admin.from('companies').update({ name: renamed }).eq('id', companies.other.id);
    expect(await companyName(companies.other.id)).toBe(renamed);
    companies.other.name = renamed;
    const { error } = await admin.from('profiles').update({ company_id: companies.other.id }).eq('id', users.developer.id);
    expect(error).toBeNull();
    expect(await companyIdOf(users.developer.id)).toBe(companies.other.id);
  });

  it('refuses a second company with the same name in another case, and deleting a company in use', async () => {
    const { error: duplicate } = await supabaseAdmin.from('companies').insert({ name: companies.own.name.toUpperCase(), slug: `dup-${stamp}` });
    expect(duplicate?.code).toBe('23505');
    const { error: inUse } = await supabaseAdmin.from('companies').delete().eq('id', companies.own.id);
    expect(inUse?.code).toBe('23503');
  });
});
