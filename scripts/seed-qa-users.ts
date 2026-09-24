// Seeds the 9 QA accounts (3 per role) used by frontend/tests/e2e/qa and
// frontend/tests/MANUAL_QA_CHECKLIST.md.
//
// Idempotent: creates missing auth users, then resets every account's
// password and profile (role, company, is_active) to its seeded state, so a
// run interrupted mid role-change or deactivation test is repaired.
//
// Run from anywhere: bun run scripts/seed-qa-users.ts
// Keys are read from the environment, falling back to the repo-root .env.
// Never hardcode keys here.

import { existsSync, readFileSync } from 'node:fs';

type Role = 'developer' | 'admin' | 'client';
interface QaAccount { email: string; password: string; role: Role; company_name: string }

const QP = 'QP Technologies';
export const QA_ACCOUNTS: QaAccount[] = [
  ...[1, 2, 3].map(n => ({ email: `dev${n}@qp.local`, password: 'DevPassword123!', role: 'developer' as Role, company_name: QP })),
  ...[1, 2, 3].map(n => ({ email: `admin${n}@qp.local`, password: 'AdminPassword123!', role: 'admin' as Role, company_name: QP })),
  { email: 'client1@acme.example.com', password: 'ClientPassword123!', role: 'client', company_name: 'Acme Semiconductor' },
  { email: 'client2@globex.example.com', password: 'ClientPassword123!', role: 'client', company_name: 'Globex Devices' },
  { email: 'client3@initech.example.com', password: 'ClientPassword123!', role: 'client', company_name: 'Initech Microsystems' },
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
      body: JSON.stringify({ id, email: u.email, role: u.role, company_name: u.company_name, is_active: true }),
    });
    console.log(`${ids.has(u.email) ? 'reset' : 'created'}  ${u.email} (${u.role})`);
  }
}

if (import.meta.main) await seedQaUsers();
