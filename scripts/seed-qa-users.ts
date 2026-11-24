// Seeds the 10 QA accounts (3 per role, plus client4) used by frontend/tests/e2e/qa and
// frontend/tests/MANUAL_QA_CHECKLIST.md.
//
// Idempotent: upserts the QA companies (#198) by slug, creates missing auth
// users, then resets every account's password and profile (role, company,
// names, is_active) to its seeded state,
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
  // company: the slug of one of QA_COMPANIES.
  email: string; password: string; role: Role; company: string;
  first_name: string | null; last_name: string | null;
}

// Every key on every row: PostgREST upserts need the same columns per row.
const company = (name: string, slug: string, details: Record<string, string> = {}) => ({
  name, slug, is_active: true, main_phone: null, contact_email: null, notes: null,
  ...Object.fromEntries(['billing', 'shipping'].flatMap(kind =>
    ['line1', 'line2', 'city', 'region', 'postal_code', 'country'].map(part => [`${kind}_${part}`, null]))),
  ...details,
});

// Acme carries full details: a new build sheet of client1 starts with its
// name, billing address and main phone in the header.
export const QA_COMPANIES = [
  company('QP Technologies', 'qp-technologies'),
  company('Acme Semiconductor', 'acme-semiconductor', {
    main_phone: '+1 512 555 0100', contact_email: 'purchasing@acme.example.com',
    billing_line1: '100 Wafer Way', billing_city: 'Austin', billing_region: 'TX', billing_postal_code: '78701', billing_country: 'USA',
    shipping_line1: 'Dock 4, 100 Wafer Way', shipping_city: 'Austin', shipping_region: 'TX', shipping_postal_code: '78701', shipping_country: 'USA',
  }),
  company('Globex Devices', 'globex-devices'),
  company('Initech Microsystems', 'initech-microsystems'),
  company('Umbrella Photonics', 'umbrella-photonics'),
];

const QP = 'qp-technologies';
export const QA_ACCOUNTS: QaAccount[] = [
  ...[1, 2, 3].map(n => ({ email: `dev${n}@qp.local`, password: 'DevPassword123!', role: 'developer' as Role, company: QP, first_name: 'Dev', last_name: `User ${n}` })),
  ...[1, 2, 3].map(n => ({ email: `admin${n}@qp.local`, password: 'AdminPassword123!', role: 'admin' as Role, company: QP, first_name: 'Admin', last_name: `User ${n}` })),
  { email: 'client1@acme.example.com', password: 'ClientPassword123!', role: 'client', company: 'acme-semiconductor', first_name: 'Casey', last_name: 'Acme' },
  { email: 'client2@globex.example.com', password: 'ClientPassword123!', role: 'client', company: 'globex-devices', first_name: 'Jordan', last_name: 'Globex' },
  { email: 'client3@initech.example.com', password: 'ClientPassword123!', role: 'client', company: 'initech-microsystems', first_name: 'Riley', last_name: 'Initech' },
  { email: 'client4@umbrella.example.com', password: 'ClientPassword123!', role: 'client', company: 'umbrella-photonics', first_name: null, last_name: null },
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

// Upserts the QA companies by slug; answers each slug's company id.
async function seedQaCompanies(): Promise<Map<string, string>> {
  const rows = await call('/rest/v1/companies?on_conflict=slug', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify(QA_COMPANIES),
  });
  return new Map(rows.map((row: { slug: string; id: string }) => [row.slug, row.id]));
}

export async function seedQaUsers(): Promise<void> {
  const companyIds = await seedQaCompanies();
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
        id, email: u.email, role: u.role, company_id: companyIds.get(u.company),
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
