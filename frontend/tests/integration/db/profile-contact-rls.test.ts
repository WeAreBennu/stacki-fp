// Integration tests for 20261121120000_profile_contact_details.sql (#125): a
// client reads only their own contact details and cannot read or write
// another user's; nobody signed in writes them directly (the audited server
// route, service role, is the only writer); the CHECK constraints hold.
// Requires the local docker-compose stack.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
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

const CONTACT = 'phone, secondary_contact_name, secondary_contact_email, secondary_contact_phone';
const stamp = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const company = { id: '', name: `Contact Co ${stamp}` };
const users = {
  alice: { id: '', email: `pc-alice-${stamp}@example.com` },
  bob: { id: '', email: `pc-bob-${stamp}@example.com` },
};
const bobContact = {
  phone: '+1 512 555 0101',
  secondary_contact_name: 'Bob Proxy',
  secondary_contact_email: 'proxy@example.com',
  secondary_contact_phone: '+1 512 555 0102',
};

const contactOf = async (userId: string) =>
  (await supabaseAdmin.from('profiles').select(CONTACT).eq('id', userId).single()).data;

beforeAll(async () => {
  const slug = company.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const { data, error } = await supabaseAdmin.from('companies').insert({ name: company.name, slug }).select('id').single();
  if (error || !data) throw new Error(`create company: ${error?.message}`);
  company.id = data.id;
  for (const user of Object.values(users)) {
    const created = await supabaseAdmin.auth.admin.createUser({ email: user.email, email_confirm: true });
    if (created.error || !created.data.user) throw new Error(`create ${user.email}: ${created.error?.message}`);
    user.id = created.data.user.id;
    await supabaseAdmin.from('profiles').insert({ id: user.id, email: user.email, role: 'client', is_active: true, company_id: company.id });
  }
  const { error: seedError } = await supabaseAdmin.from('profiles').update(bobContact).eq('id', users.bob.id);
  if (seedError) throw new Error(`seed bob: ${seedError.message}`);
});

afterAll(async () => {
  for (const { id } of Object.values(users)) {
    if (!id) continue;
    await supabaseAdmin.from('profiles').delete().eq('id', id);
    await supabaseAdmin.auth.admin.deleteUser(id);
  }
  if (company.id) await supabaseAdmin.from('companies').delete().eq('id', company.id);
});

describe('profile contact details: another user', () => {
  it('a client cannot read another user\'s contact details', async () => {
    const client = await signInByEmailLink(supabaseAdmin, anonClient, users.alice.email);
    const { data, error } = await client.from('profiles').select(CONTACT).eq('id', users.bob.id);
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it('a client cannot write another user\'s contact details', async () => {
    const client = await signInByEmailLink(supabaseAdmin, anonClient, users.alice.email);
    const { data } = await client.from('profiles').update({ phone: '+1 000' }).eq('id', users.bob.id).select('id');
    expect(data ?? []).toEqual([]);
    expect(await contactOf(users.bob.id)).toEqual(bobContact);
  });
});

describe('profile contact details: own row', () => {
  it('a client reads their own contact details', async () => {
    const client = await signInByEmailLink(supabaseAdmin, anonClient, users.bob.email);
    const { data } = await client.from('profiles').select(CONTACT).eq('id', users.bob.id).single();
    expect(data).toEqual(bobContact);
  });

  it('a client cannot write them directly: only the audited server route does', async () => {
    const client = await signInByEmailLink(supabaseAdmin, anonClient, users.alice.email);
    const { error } = await client.from('profiles').update({ phone: '+1 512 555 0199' }).eq('id', users.alice.id);
    expect(error?.code).toBe('42501');
    expect((await contactOf(users.alice.id))?.phone).toBeNull();
  });

  it('still lets a client change their other own fields', async () => {
    const client = await signInByEmailLink(supabaseAdmin, anonClient, users.alice.email);
    const { error } = await client.from('profiles').update({ job_title: 'Engineer' }).eq('id', users.alice.id);
    expect(error).toBeNull();
  });
});

describe('profile contact details: constraints', () => {
  const write = (values: Record<string, unknown>) => supabaseAdmin.from('profiles').update(values).eq('id', users.alice.id);

  it('refuses a secondary name without an email, and a secondary phone without a name', async () => {
    expect((await write({ secondary_contact_name: 'Proxy' })).error?.code).toBe('23514');
    expect((await write({ secondary_contact_phone: '+1 512' })).error?.code).toBe('23514');
  });

  it('refuses an invalid email and an over-long phone', async () => {
    expect((await write({ secondary_contact_name: 'Proxy', secondary_contact_email: 'nope' })).error?.code).toBe('23514');
    expect((await write({ phone: 'x'.repeat(51) })).error?.code).toBe('23514');
  });

  it('accepts a complete secondary contact through the service role', async () => {
    const values = { phone: '+1 512 555 0103', secondary_contact_name: 'Proxy', secondary_contact_email: 'proxy@example.com' };
    expect((await write(values)).error).toBeNull();
    expect(await contactOf(users.alice.id)).toEqual({ ...values, secondary_contact_phone: null });
  });
});
