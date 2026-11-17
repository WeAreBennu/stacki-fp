// Seeds the 10 QA accounts (3 per role, plus client4) used by frontend/tests/e2e/qa and
// frontend/tests/MANUAL_QA_CHECKLIST.md.
//
// Idempotent: creates missing auth users, then resets every account's
// password and profile (role, company, names, is_active) to its seeded state,
// so a run interrupted mid role-change or deactivation test is repaired.
// client4 is always reset to no name: it is the account-completion target
// (first magic-link sign-in lands on /auth/signup).
//
// Run from anywhere: bun run scripts/seed-qa-users.ts
// Keys are read from the environment, falling back to the repo-root .env.
// Never hardcode keys here.
//
// Local only: the accounts have well-known passwords, so it refuses a
// non-local SUPABASE_URL unless --allow-remote is passed (disposable staging
// only, never production).

import { existsSync, readFileSync } from 'node:fs';
import { assertLocalOrAllowed } from './lib/supabaseTarget.ts';

type Role = 'developer' | 'admin' | 'client';
interface QaAccount {
  email: string; password: string; role: Role; company_name: string;
  first_name: string | null; last_name: string | null;
}

const QP = 'QP Technologies';
export const QA_ACCOUNTS: QaAccount[] = [
  ...[1, 2, 3].map(n => ({ email: `dev${n}@qp.local`, password: 'DevPassword123!', role: 'developer' as Role, company_name: QP, first_name: 'Dev', last_name: `User ${n}` })),
  ...[1, 2, 3].map(n => ({ email: `admin${n}@qp.local`, password: 'AdminPassword123!', role: 'admin' as Role, company_name: QP, first_name: 'Admin', last_name: `User ${n}` })),
  { email: 'client1@acme.example.com', password: 'ClientPassword123!', role: 'client', company_name: 'Acme Semiconductor', first_name: 'Casey', last_name: 'Acme' },
  { email: 'client2@globex.example.com', password: 'ClientPassword123!', role: 'client', company_name: 'Globex Devices', first_name: 'Jordan', last_name: 'Globex' },
  { email: 'client3@initech.example.com', password: 'ClientPassword123!', role: 'client', company_name: 'Initech Microsystems', first_name: 'Riley', last_name: 'Initech' },
  { email: 'client4@umbrella.example.com', password: 'ClientPassword123!', role: 'client', company_name: 'Umbrella Photonics', first_name: null, last_name: null },
];

function readEnvFile(): Record<string, string> {
  const file = new URL('../.env', import.meta.url);
  if (!existsSync(file)) return {};
  return Object.fromEntries(
    readFileSync(file, 'utf8').split(/\r?\n/).filter(l => /^[A-Z_]+=/.test(l))
      .map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^["']|["']$/g, '')]),
  );
}

const fileEnv = readEnvFile();
const BASE = process.env.SUPABASE_URL ?? 'http://localhost:8000';
const KEY = process.env.SERVICE_ROLE_KEY ?? fileEnv.SERVICE_ROLE_KEY;
if (!KEY) throw new Error('SERVICE_ROLE_KEY missing: set it in the environment or the repo-root .env');
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };

async function call(path: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(`${BASE}${path}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${path} -> ${res.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

async function existingUserIds(): Promise<Map<string, string>> {
  const body = await call('/auth/v1/admin/users?page=1&per_page=1000');
  return new Map((body.users ?? []).map((u: any) => [String(u.email).toLowerCase(), u.id]));
}

export async function seedQaUsers(): Promise<void> {
  const ids = await existingUserIds();
  for (const u of QA_ACCOUNTS) {
    let id = ids.get(u.email);
    if (id) {
      await call(`/auth/v1/admin/users/${id}`, { method: 'PUT', body: JSON.stringify({ password: u.password }) });
    } else {
      const created = await call('/auth/v1/admin/users', {
        method: 'POST', body: JSON.stringify({ email: u.email, password: u.password, email_confirm: true }),
      });
      id = created.id as string;
    }
    await call('/rest/v1/profiles?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        id, email: u.email, role: u.role, company_name: u.company_name,
        first_name: u.first_name, last_name: u.last_name, job_title: null, is_active: true,
        must_change_password: false,
      }),
    });
    console.log(`${ids.has(u.email) ? 'reset' : 'created'}  ${u.email} (${u.role})`);
  }
}

if (import.meta.main) {
  assertLocalOrAllowed('seed-qa-users.ts', BASE, process.argv.slice(2));
  await seedQaUsers();
}
