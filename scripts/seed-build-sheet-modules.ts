// Seeds the build-sheet flow row and its 14 module rows into form_schemas.
//
// Safe to re-run: it only creates rows whose slug is missing. It never PATCHes
// and never overwrites existing rows, so edits made in the database are kept.
// A soft-deleted row is reported as "(deleted, not restored)" and left alone.
// The trigger on form_schemas writes revision 1 for each new row.
//
// Run from the repo root: bun run scripts/seed-build-sheet-modules.ts
// Keys are read from the environment, falling back to the repo-root .env.
// Requires scripts/seed-qa-users.ts to have run first (creator = dev1@qp.local).

import { existsSync, readFileSync } from 'node:fs';
import { BUILD_SHEET_MODULES } from '../frontend/src/lib/flows/modules/index.ts';

const CREATOR_EMAIL = 'dev1@qp.local';
const FLOW = {
  name: 'QP Build Sheet',
  slug: 'build-sheet',
  description: 'Build sheet order flow. Steps are defined in code.',
  kind: 'flow',
  schema: { steps: [] },
};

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

async function creatorId(): Promise<string> {
  const rows = await call(`/rest/v1/profiles?email=eq.${CREATOR_EMAIL}&select=id`);
  if (!rows?.length) throw new Error('Creator profile not found. Run scripts/seed-qa-users.ts first');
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

export async function seedBuildSheet(): Promise<void> {
  const createdBy = await creatorId();
  for (const m of BUILD_SHEET_MODULES) {
    await seedRow({
      name: m.name, slug: m.slug, description: m.description, kind: 'module', schema: { steps: m.steps },
    }, createdBy);
  }
  await seedRow(FLOW, createdBy);
}

if (import.meta.main) await seedBuildSheet();
