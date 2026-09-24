// Session helpers. Auth is a Supabase Bearer token that supabase-js keeps
// in localStorage (not a cookie), so a logged-in browser is just a
// storageState whose localStorage holds the session under STORAGE_KEY.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Browser, BrowserContext } from '@playwright/test';
import { ACCOUNTS, type AccountKey } from './accounts';
import { ANON_KEY, APP_URL, STORAGE_KEY, SUPABASE_URL } from './env';

export interface Session {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at: number;
  token_type: string;
  user: { id: string; email: string };
}

export const AUTH_DIR = resolve(process.cwd(), 'tests/e2e/qa/.auth');

export function statePath(key: AccountKey): string {
  return resolve(AUTH_DIR, `${key}.json`);
}

// Real GoTrue password grant: a new, independent session each call.
export async function passwordGrant(email: string, password: string): Promise<Session> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`password grant for ${email} failed: ${res.status} ${JSON.stringify(body)}`);
  return { ...body, expires_at: body.expires_at ?? Math.floor(Date.now() / 1000) + body.expires_in };
}

export function storageStateFor(session: Session) {
  return {
    cookies: [],
    origins: [{ origin: APP_URL, localStorage: [{ name: STORAGE_KEY, value: JSON.stringify(session) }] }],
  };
}

export async function saveState(key: AccountKey): Promise<void> {
  const { email, password } = ACCOUNTS[key];
  mkdirSync(AUTH_DIR, { recursive: true });
  writeFileSync(statePath(key), JSON.stringify(storageStateFor(await passwordGrant(email, password))));
}

function savedSession(key: AccountKey): Session {
  const file = statePath(key);
  if (!existsSync(file)) throw new Error(`no storage state for ${key}: run the qa-setup project`);
  const state = JSON.parse(readFileSync(file, 'utf8'));
  return JSON.parse(state.origins[0].localStorage[0].value);
}

// Bearer token of the shared, setup-created session for an account.
export function tokenFor(key: AccountKey): string {
  return savedSession(key).access_token;
}

export function userIdFor(key: AccountKey): string {
  return savedSession(key).user.id;
}

// A context sharing the setup session. Never sign out from one of these:
// supabase-js signOut() is global and would revoke it for every worker.
export function sharedContext(browser: Browser, key: AccountKey): Promise<BrowserContext> {
  return browser.newContext({ storageState: statePath(key) });
}

// A context with its own brand-new session, safe to sign out or deactivate.
export async function freshContext(browser: Browser, key: AccountKey): Promise<BrowserContext> {
  const { email, password } = ACCOUNTS[key];
  return browser.newContext({ storageState: storageStateFor(await passwordGrant(email, password)) });
}
