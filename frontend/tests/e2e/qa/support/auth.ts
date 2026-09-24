// Session helpers. The app keeps the Supabase session in cookies written by
// @supabase/ssr, so a logged-in browser is a storageState holding those
// cookies. They are produced with @supabase/ssr itself, so the format (name,
// chunking, encoding) always matches what the app reads.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServerClient } from '@supabase/ssr';
import type { Browser, BrowserContext } from '@playwright/test';
import { ACCOUNTS, type AccountKey } from './accounts';
import { ANON_KEY, APP_URL, SUPABASE_URL } from './env';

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

const sessionPath = (key: AccountKey) => resolve(AUTH_DIR, `${key}.session.json`);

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

// The session cookies the app's browser client would have written.
export async function sessionCookies(session: Session) {
  const jar: { name: string; value: string; maxAge?: number }[] = [];
  const client = createServerClient(SUPABASE_URL, ANON_KEY, {
    cookies: {
      getAll: () => [],
      setAll: list => list.forEach(({ name, value, options }) => jar.push({ name, value, maxAge: options.maxAge })),
    },
  });
  const { error } = await client.auth.setSession(session);
  if (error) throw new Error(`could not build session cookies: ${error.message}`);

  const { hostname } = new URL(APP_URL);
  return jar
    .filter(c => c.value)
    .map(c => ({
      name: c.name,
      value: c.value,
      domain: hostname,
      path: '/',
      expires: Math.floor(Date.now() / 1000) + (c.maxAge ?? 3600),
      httpOnly: false,
      secure: false,
      sameSite: 'Lax' as const,
    }));
}

export async function storageStateFor(session: Session) {
  return { cookies: await sessionCookies(session), origins: [] };
}

export async function saveState(key: AccountKey): Promise<void> {
  const { email, password } = ACCOUNTS[key];
  mkdirSync(AUTH_DIR, { recursive: true });
  const session = await passwordGrant(email, password);
  writeFileSync(sessionPath(key), JSON.stringify(session));
  writeFileSync(statePath(key), JSON.stringify(await storageStateFor(session)));
}

function savedSession(key: AccountKey): Session {
  const file = sessionPath(key);
  if (!existsSync(file)) throw new Error(`no saved session for ${key}: run the qa-setup project`);
  return JSON.parse(readFileSync(file, 'utf8'));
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
  return browser.newContext({ storageState: await storageStateFor(await passwordGrant(email, password)) });
}

// True if the browser context still holds a Supabase session cookie.
export async function hasSessionCookie(context: BrowserContext): Promise<boolean> {
  return (await context.cookies()).some(c => /^sb-.+-auth-token/.test(c.name) && c.value.length > 0);
}
