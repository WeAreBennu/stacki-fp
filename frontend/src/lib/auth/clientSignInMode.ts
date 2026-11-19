// How clients sign in: `password` (MVP default, no email needed) or
// `email_link` (invite + magic link only, PR #186). Stored in
// public.auth_settings so the Supabase access token hook and the app agree
// (supabase/migrations/20261116130000_client_sign_in_mode.sql).
//
// Everything here is pure (safe in the browser bundle too). Reading the mode
// from the database lives in ./clientSignInModeStore.ts.

import { isStaffRole, type UserRole } from '@/lib/users/types';

export const CLIENT_SIGN_IN_MODES = ['password', 'email_link'] as const;
export type ClientSignInMode = (typeof CLIENT_SIGN_IN_MODES)[number];

// The hook reads a missing row the same way.
export const DEFAULT_CLIENT_SIGN_IN_MODE: ClientSignInMode = 'password';

export function parseClientSignInMode(value: unknown): ClientSignInMode {
  return (CLIENT_SIGN_IN_MODES as readonly unknown[]).includes(value)
    ? (value as ClientSignInMode)
    : DEFAULT_CLIENT_SIGN_IN_MODE;
}

// Whether someone with `role` may hold a password at all (create, reset, sign in).
export function usesPassword(role: UserRole, mode: ClientSignInMode): boolean {
  return isStaffRole(role) || mode === 'password';
}

// The mode that applies to someone with `role`: staff always use a password,
// so only a client's mode is read (through `loadMode`).
export async function signInModeFor(role: UserRole, loadMode: () => Promise<ClientSignInMode>): Promise<ClientSignInMode> {
  return isStaffRole(role) ? 'password' : loadMode();
}

// A client session that did not come from an email link is refused only in
// email_link mode.
export function requiresEmailLinkSession(role: UserRole, mode: ClientSignInMode): boolean {
  return !usesPassword(role, mode);
}

// The forced password change applies only to someone who signs in with a
// password; a client in email_link mode has no password to change.
export function mustChangePasswordNow(
  user: { role: UserRole; must_change_password: boolean },
  mode: ClientSignInMode
): boolean {
  return user.must_change_password && usesPassword(user.role, mode);
}

export interface ModeCacheDeps {
  load: () => Promise<ClientSignInMode>;
  now: () => number;
  ttlMs: number;
}

// Remembers the mode for `ttlMs` per server instance, so a request does not
// read auth_settings every time. A failed load is not cached.
export function createModeCache({ load, now, ttlMs }: ModeCacheDeps): () => Promise<ClientSignInMode> {
  let cached: { mode: ClientSignInMode; at: number } | null = null;
  return async () => {
    if (cached && now() - cached.at < ttlMs) return cached.mode;
    const mode = await load();
    cached = { mode, at: now() };
    return mode;
  };
}
