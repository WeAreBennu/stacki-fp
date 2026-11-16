// Integration tests for 20261116160000_admin_only_profile_writes.sql: only
// admins may insert, update or delete other people's profiles through the
// API. Developers can still read them. Requires the local docker-compose
// stack, in client sign-in mode `password` (the default).

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://localhost:8000';
const ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SERVICE_ROLE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const NO_SESSION_PERSISTENCE = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};
const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, NO_SESSION_PERSISTENCE);

const PASSWORD = 'TestPassword123!';
const stamp = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const users = {
  admin: { id: '', email: `prof-admin-${stamp}@example.com`, role: 'admin' },
  developer: { id: '', email: `prof-dev-${stamp}@example.com`, role: 'developer' },
  target: { id: '', email: `prof-target-${stamp}@example.com`, role: 'client' },
};

async function signIn(email: string): Promise<SupabaseClient> {
  const client = createClient(SUPABASE_URL, ANON_KEY, NO_SESSION_PERSISTENCE);
  const { error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw new Error(`sign-in ${email}: ${error.message}`);
  return client;
}

const companyOf = async (id: string) =>
  (await supabaseAdmin.from('profiles').select('company_name').eq('id', id).single()).data?.company_name;

beforeAll(async () => {
  for (const user of Object.values(users)) {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({ email: user.email, password: PASSWORD, email_confirm: true });
    if (error || !data.user) throw new Error(`create ${user.email}: ${error?.message}`);
    user.id = data.user.id;
    await supabaseAdmin.from('profiles').insert({ id: user.id, email: user.email, role: user.role, is_active: true });
  }
});

afterAll(async () => {
  for (const { id } of Object.values(users)) {
    if (!id) continue;
    await supabaseAdmin.from('profiles').delete().eq('id', id);
    await supabaseAdmin.auth.admin.deleteUser(id);
  }
});

describe('profiles: only admins manage other accounts', () => {
  it('a developer can read profiles but not update or delete another one', async () => {
    const dev = await signIn(users.developer.email);

    const { data: read } = await dev.from('profiles').select('id').eq('id', users.target.id);
    expect(read).toHaveLength(1);

    await dev.from('profiles').update({ company_name: 'dev was here' }).eq('id', users.target.id);
    expect(await companyOf(users.target.id)).not.toBe('dev was here');

    await dev.from('profiles').delete().eq('id', users.target.id);
    expect((await supabaseAdmin.from('profiles').select('id').eq('id', users.target.id)).data).toHaveLength(1);
  });

  it('a developer cannot insert a profile', async () => {
    const dev = await signIn(users.developer.email);
    const { error } = await dev.from('profiles').insert({ id: users.developer.id, email: 'x@example.com', role: 'admin', is_active: true });
    expect(error).not.toBeNull();
  });

  it('an admin can update another profile', async () => {
    const admin = await signIn(users.admin.email);
    await admin.from('profiles').update({ company_name: 'admin set this' }).eq('id', users.target.id);
    expect(await companyOf(users.target.id)).toBe('admin set this');
  });
});
