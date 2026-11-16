// Seeds the build-sheet flow row and its 14 module rows into form_schemas.
//
// Safe to re-run: it only creates rows whose slug is missing. It never PATCHes
// and never overwrites existing rows, so edits made in the database are kept.
// A soft-deleted row is reported as "(deleted, not restored)" and left alone.
// The trigger on form_schemas writes revision 1 for each new row.
//
// Run from the repo root: bun run scripts/seed-build-sheet-modules.ts [--creator <email>]
// Keys are read from the environment, falling back to the repo-root .env.
//
// The creator owns the flow row and the 14 module rows. It must be an existing
// profile with role admin or developer. Pass --creator <email> or set
// SEED_CREATOR_EMAIL. Only against a local Supabase (SUPABASE_URL unset or
// localhost) does it default to dev1@qp.local, which needs scripts/seed-qa-users.ts
// to have run first. Hosted projects never run seed-qa-users.ts: name a real
// admin (see scripts/bootstrap-admin.ts) instead.

import { readEnvFile } from './lib/repoEnv.ts';
import { isCreatorRole, resolveCreatorEmail } from './lib/supabaseTarget.ts';
import { BUILD_SHEET_MODULES } from '../frontend/src/lib/flows/modules/index.ts';

const FLOW = {
  name: 'QP Build Sheet',
  slug: 'build-sheet',
  description: 'Build sheet order flow. Steps are defined in code.',
  kind: 'flow',
  schema: { steps: [] },
};

const fileEnv = readEnvFile();
const BASE = process.env.SUPABASE_URL ?? 'http://localhost:8000';
const KEY = process.env.SERVICE_ROLE_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? fileEnv.SERVICE_ROLE_KEY;
if (!KEY) throw new Error('SERVICE_ROLE_KEY missing: set it in the environment or the repo-root .env');
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };

async function call(path: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(`${BASE}${path}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${path} -> ${res.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

async function creatorId(email: string): Promise<string> {
  const rows = await call(`/rest/v1/profiles?email=eq.${encodeURIComponent(email)}&select=id,role`);
  if (!rows?.length) {
    throw new Error(`Creator profile ${email} not found. Create it first (locally: scripts/seed-qa-users.ts; hosted: scripts/bootstrap-admin.ts)`);
  }
  if (!isCreatorRole(rows[0].role)) {
    throw new Error(`Creator ${email} has role "${rows[0].role}"; it must be an admin or developer`);
  }
  return rows[0].id as string;
}

async function seedRow(
  row: { name: string; slug: string; description: string; kind: string; schema: unknown },
  createdBy: string,
): Promise<void> {
  const found = await call(`/rest/v1/form_schemas?slug=eq.${row.slug}&select=id,deleted_at`);
  if (found.length === 0) {
    await call('/rest/v1/form_schemas', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ ...row, version: 1, created_by: createdBy }),
    });
    console.log(`created ${row.slug}`);
  } else if (found[0].deleted_at) {
    console.log(`kept ${row.slug} (deleted, not restored)`);
  } else {
    console.log(`kept ${row.slug}`);
  }
}

export async function seedBuildSheet(creatorEmail: string): Promise<void> {
  const createdBy = await creatorId(creatorEmail);
  for (const m of BUILD_SHEET_MODULES) {
    await seedRow({
      name: m.name, slug: m.slug, description: m.description, kind: 'module', schema: { steps: m.steps },
    }, createdBy);
  }
  await seedRow(FLOW, createdBy);
}

if (import.meta.main) {
  await seedBuildSheet(resolveCreatorEmail({ url: BASE, argv: process.argv.slice(2), env: process.env }));
}
