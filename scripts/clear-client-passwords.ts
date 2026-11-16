// One-off: run when switching client sign-in to `email_link`
// (docs/auth-setup.md). Makes every client's current password unusable and
// clears their must_change_password flag, so clients sign in only with the
// email link from then on. Staff are not touched.
//
// The admin API cannot store an empty password, so each client gets a long
// random password that is never shown or kept: nobody can sign in with it.
// Their old password is gone for good; this cannot be undone (an admin can
// still set a new temporary password later, in password mode).
//
// Dry run by default (lists the accounts it would change):
//   bun run scripts/clear-client-passwords.ts
// Apply:
//   bun run scripts/clear-client-passwords.ts --confirm
//
// Keys come from the environment (SUPABASE_URL, SERVICE_ROLE_KEY), falling
// back to the repo-root .env. Point SUPABASE_URL at the hosted project to run
// it there. Never hardcode keys here.

import { existsSync, readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

interface ClientRow {
  id: string;
  email: string;
}

function readEnvFile(): Record<string, string> {
  const file = new URL('../.env', import.meta.url);
  if (!existsSync(file)) return {};
  return Object.fromEntries(
    readFileSync(file, 'utf8').split(/\r?\n/).filter(l => /^[A-Z_]+=/.test(l))
      .map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^["']|["']$/g, '')]),
  );
}

const fileEnv = readEnvFile();
const BASE = process.env.SUPABASE_URL ?? fileEnv.SUPABASE_URL ?? 'http://localhost:8000';
const KEY = process.env.SERVICE_ROLE_KEY ?? fileEnv.SERVICE_ROLE_KEY;
if (!KEY) throw new Error('SERVICE_ROLE_KEY missing: set it in the environment or the repo-root .env');
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };

async function call(path: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(`${BASE}${path}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${path} -> ${res.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

const unusablePassword = () => `${randomBytes(48).toString('base64url')}aA1!`;

async function clientAccounts(): Promise<ClientRow[]> {
  return call('/rest/v1/profiles?role=eq.client&select=id,email&order=email');
}

async function clearPassword({ id }: ClientRow): Promise<void> {
  await call(`/auth/v1/admin/users/${id}`, { method: 'PUT', body: JSON.stringify({ password: unusablePassword() }) });
  await call(`/rest/v1/profiles?id=eq.${id}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ must_change_password: false }),
  });
}

export async function clearClientPasswords(confirm: boolean): Promise<void> {
  const clients = await clientAccounts();
  console.log(`${clients.length} client account(s) on ${BASE}`);
  for (const client of clients) {
    if (confirm) await clearPassword(client);
    console.log(`${confirm ? 'cleared ' : 'would clear '} ${client.email}`);
  }
  if (!confirm) console.log('Dry run: nothing changed. Re-run with --confirm to apply.');
}

if (import.meta.main) await clearClientPasswords(process.argv.includes('--confirm'));
