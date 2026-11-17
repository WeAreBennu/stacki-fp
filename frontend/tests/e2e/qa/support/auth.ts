// Session helpers. The app keeps the Supabase session in cookies written by
// @supabase/ssr, so a logged-in browser is a storageState holding those
// cookies. They are produced with @supabase/ssr itself, so the format (name,
// chunking, encoding) always matches what the app reads.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServerClient } from '@supabase/ssr';
import type { Browser, BrowserContext } from '@playwright/test';
import { ACCOUNTS, type Account, type AccountKey } from './accounts';
import { ANON_KEY, APP_URL, SERVICE_ROLE_KEY, SUPABASE_URL } from './env';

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

// A client session the way a client gets one in `email_link` mode: the admin
// API issues a magic link, and verifying its hashed token yields a session
// whose `amr` is `otp`. Works in both modes. In `email_link` mode a client's
// password session is refused, so 22-email-links uses this for clients.
export async function magicLinkSession(email: string): Promise<Session> {
  const link = await fetch(`${SUPABASE_URL}/auth/v1/admin/generate_link`, {
    method: 'POST',
    headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'magiclink', email }),
  });
  const linkBody = await link.json();
  if (!link.ok) throw new Error(`generate_link for ${email} failed: ${link.status} ${JSON.stringify(linkBody)}`);

  const hashed = linkBody.hashed_token ?? linkBody.properties?.hashed_token;
  const verify = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'magiclink', token_hash: hashed }),
  });
  const body = await verify.json();
  if (!verify.ok) throw new Error(`verify for ${email} failed: ${verify.status} ${JSON.stringify(body)}`);
  return { ...body, expires_at: body.expires_at ?? Math.floor(Date.now() / 1000) + body.expires_in };
}

// A new, independent session the way this account signs in in `password`
// mode, the mode the QA suite runs in: everyone by password.
export function signInSession({ email, password }: Account): Promise<Session> {
  return passwordGrant(email, password);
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
  mkdirSync(AUTH_DIR, { recursive: true });
  const session = await signInSession(ACCOUNTS[key]);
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
  return browser.newContext({ storageState: await storageStateFor(await signInSession(ACCOUNTS[key])) });
}

// True if the session in this browser context can still be refreshed, i.e.
// GoTrue has not signed it out. Reads the cookies the app wrote.
export async function sessionRefreshWorks(context: BrowserContext): Promise<boolean> {
  const jar = (await context.cookies()).map(c => ({ name: c.name, value: c.value }));
  const client = createServerClient(SUPABASE_URL, ANON_KEY, { cookies: { getAll: () => jar, setAll: () => {} } });
  const { data } = await client.auth.getSession();
  if (!data.session) return false;
  const { error } = await client.auth.refreshSession();
  return error === null;
}

// True if a session minted outside the browser can still be refreshed.
export async function refreshTokenWorks(refreshToken: string): Promise<boolean> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  return res.ok;
}

// True if the browser context still holds a Supabase session cookie.
export async function hasSessionCookie(context: BrowserContext): Promise<boolean> {
  return (await context.cookies()).some(c => /^sb-.+-auth-token/.test(c.name) && c.value.length > 0);
}
