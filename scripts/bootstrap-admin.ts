// Creates the first admin on a hosted Supabase project. Signups are disabled
// and admins add users inside the app, so the very first admin has no other way in.
//
// Usage (URL and service role key from the environment, never from a committed file):
//   SUPABASE_URL=https://<ref>.supabase.co SERVICE_ROLE_KEY=<service role key> \
//   BOOTSTRAP_ADMIN_PASSWORD='<temporary password>' \
//   bun run scripts/bootstrap-admin.ts --email you@example.com
//
// Options:
//   --email <email>        or BOOTSTRAP_ADMIN_EMAIL
//   --password <value>     or BOOTSTRAP_ADMIN_PASSWORD (prefer the env var; argv is visible in ps)
//   --promote-existing     the user/profile may already exist: set the profile to admin
//                          (creates the profile if only the auth user exists). No password is set.
//
// Without --promote-existing it refuses when the auth user or the profile exists.
// If the profile insert fails after the auth user was created, the auth user is
// deleted again so nothing is left orphaned. The password is never logged.
// SUPABASE_SERVICE_ROLE_KEY is accepted as an alias of SERVICE_ROLE_KEY.

import { planBootstrap, parseBootstrapArgs } from './lib/bootstrapAdmin.ts';
import { readEnvFile } from './lib/repoEnv.ts';

const env = { ...readEnvFile(), ...process.env };
const BASE = env.SUPABASE_URL ?? 'http://localhost:8000';
const KEY = env.SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;

async function call(path: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      apikey: KEY!, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${path} -> ${res.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

async function findAuthUserId(email: string): Promise<string | null> {
  for (let page = 1; ; page++) {
    const body = await call(`/auth/v1/admin/users?page=${page}&per_page=1000`);
    const users: { id: string; email?: string }[] = body.users ?? [];
    const hit = users.find(u => u.email?.toLowerCase() === email);
    if (hit) return hit.id;
    if (users.length < 1000) return null;
  }
}

async function findProfileId(email: string): Promise<string | null> {
  const rows = await call(`/rest/v1/profiles?email=eq.${encodeURIComponent(email)}&select=id`);
  return rows?.[0]?.id ?? null;
}

async function insertAdminProfile(id: string, email: string): Promise<void> {
  // TODO: once must_change_password exists on profiles (parallel branch), set it to true here so the
  // temporary password has to be changed on first sign-in. Not referenced yet: the column may not exist.
  await call('/rest/v1/profiles', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ id, email, role: 'admin', is_active: true }),
  });
}

async function createUserAndProfile(email: string, password: string): Promise<void> {
  const created = await call('/auth/v1/admin/users', {
    method: 'POST', body: JSON.stringify({ email, password, email_confirm: true }),
  });
  try {
    await insertAdminProfile(created.id, email);
  } catch (error) {
    await call(`/auth/v1/admin/users/${created.id}`, { method: 'DELETE' });
    throw new Error(`Profile insert failed; the auth user was deleted again. ${(error as Error).message}`);
  }
}

async function main(): Promise<void> {
  if (!KEY) throw new Error('SERVICE_ROLE_KEY missing: set it (or SUPABASE_SERVICE_ROLE_KEY) in the environment');
  const { email, password, promoteExisting } = parseBootstrapArgs(process.argv.slice(2), env);
  const authUserId = await findAuthUserId(email);
  const profileId = await findProfileId(email);
  const plan = planBootstrap({ authUserId, profileId, promoteExisting });

  switch (plan) {
    case 'refuse-profile-exists':
      throw new Error(`A profile for ${email} already exists. Re-run with --promote-existing to make it an admin.`);
    case 'refuse-user-exists':
      throw new Error(`An auth user for ${email} already exists without a profile. Re-run with --promote-existing to give it an admin profile.`);
    case 'promote-profile':
      await call(`/rest/v1/profiles?id=eq.${profileId}`, {
        method: 'PATCH', headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ role: 'admin', is_active: true }),
      });
      break;
    case 'create-profile-for-existing-user':
      await insertAdminProfile(authUserId!, email);
      break;
    case 'create-user-and-profile':
      await createUserAndProfile(email, password!);
      break;
  }
  console.log(`${plan}: ${email} is now an active admin on ${BASE}`);
}

if (import.meta.main) await main();
