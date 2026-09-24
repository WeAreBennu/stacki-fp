// Test-only environment for the QA suite: URLs and Supabase keys.
// Precedence: process.env, then the repo-root .env, then frontend/.env.
// This file reads the service role key - never import it from src/.

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function parse(file: string): Record<string, string> {
  if (!existsSync(file)) return {};
  return Object.fromEntries(
    readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .filter(line => /^[A-Z_]+=/.test(line))
      .map(line => [
        line.slice(0, line.indexOf('=')),
        line.slice(line.indexOf('=') + 1).replace(/^["']|["']$/g, ''),
      ]),
  );
}

// Playwright is always started from frontend/ (see package.json scripts).
const env: Record<string, string | undefined> = {
  ...parse(resolve(process.cwd(), '.env')),
  ...parse(resolve(process.cwd(), '..', '.env')),
  ...process.env,
};

function required(value: string | undefined, name: string): string {
  if (!value) throw new Error(`${name} missing: set it in the environment or the repo-root .env`);
  return value;
}

export const APP_URL = env.QA_APP_URL ?? 'http://localhost:4321';
export const SUPABASE_URL = env.PUBLIC_SUPABASE_URL ?? 'http://localhost:8000';
export const MAILHOG_URL = env.QA_MAILHOG_URL ?? 'http://localhost:8025';
export const ANON_KEY = required(env.ANON_KEY ?? env.PUBLIC_SUPABASE_ANON_KEY, 'ANON_KEY');
export const SERVICE_ROLE_KEY = required(
  env.SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY,
  'SERVICE_ROLE_KEY',
);

// supabase-js default storage key: sb-<first host label>-auth-token
export const STORAGE_KEY = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;

// Unique per test run, used to prefix every row the suite creates.
export const RUN_ID = `e2e-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
