// Email sign-in links (invite, magic link and password recovery) land on
// /auth/confirm with a hashed token:
// `/auth/confirm?token_hash=<hash>&type=<invite|magiclink|recovery>`
// (supabase/templates/*.html). The server verifies the token, so the link
// works in any browser, unlike a PKCE link tied to the requesting one.
//
// Opening the link (GET) only shows a "Continue signing in" page that
// verifies nothing and sets no cookie. Its button POSTs the token back to
// /auth/confirm from the same site, and only that POST signs in. So an email
// scanner that fetches the link does not use up the one-time token, and
// another site cannot sign a visitor into someone else's account (login CSRF)
// by sending them a link.
//
// This module is the honest core of that route: parsing the link, checking
// the POST came from our own page, and deciding where it leads.
// src/lib/auth/confirmRoute.ts and src/pages/auth/confirm.astro do the I/O.

import { homeFor } from './routeAccess';
import { ACCOUNT_DEACTIVATED, LINK_INVALID, NO_ACCOUNT, loginPathFor } from './signInRefusal';
import { isProfileComplete, type CompletionFields } from '@/lib/users/profileCompletion';
import { mustChangePasswordNow, usesPassword, type ClientSignInMode } from './clientSignInMode';

export const EMAIL_CONFIRM_PATH = '/auth/confirm';

// The `type` values our email templates emit. Anything else is refused.
export const EMAIL_LINK_TYPES = ['invite', 'magiclink', 'recovery'] as const;
export type EmailLinkType = (typeof EMAIL_LINK_TYPES)[number];

export interface EmailLinkToken {
  tokenHash: string;
  type: EmailLinkType;
}

// GoTrue's hashed token is hex, optionally prefixed `pkce_`.
const TOKEN_HASH = /^[A-Za-z0-9_-]{1,256}$/;

const isEmailLinkType = (value: string | null): value is EmailLinkType =>
  (EMAIL_LINK_TYPES as readonly (string | null)[]).includes(value);

export function parseEmailLink(params: URLSearchParams): EmailLinkToken | null {
  const tokenHash = params.get('token_hash');
  const type = params.get('type');
  if (!tokenHash || !TOKEN_HASH.test(tokenHash) || !isEmailLinkType(type)) return null;
  return { tokenHash, type };
}

// Copy for the GET page, from the link alone (nothing is verified to show it).
const HEADINGS: Record<EmailLinkType, string> = {
  invite: 'Accept your invite to the QP Build Sheet Portal',
  magiclink: 'Sign in to the QP Build Sheet Portal',
  recovery: 'Reset your QP Build Sheet Portal password',
};

export function interstitialHeading(type: EmailLinkType): string {
  return HEADINGS[type];
}

export interface RequestOriginHeaders {
  origin: string | null;
  secFetchSite: string | null;
}

// A POST to /auth/confirm counts only when the browser says it came from our
// own page: `Sec-Fetch-Site: same-origin`, or an `Origin` that is one of the
// site's origins. No header, `null` or another origin is refused (fails closed).
export function isSameOriginPost(headers: RequestOriginHeaders, siteOrigins: readonly string[]): boolean {
  if (headers.secFetchSite === 'same-origin') return true;
  return headers.origin !== null && headers.origin !== 'null' && siteOrigins.includes(headers.origin);
}

// The origins a POST may come from: this request's own and the canonical site's.
export function siteOriginsFor(requestUrl: string, configuredSiteUrl: string | undefined): string[] {
  const origins = [new URL(requestUrl).origin];
  if (configuredSiteUrl) origins.push(new URL(configuredSiteUrl).origin);
  return origins;
}

// Where GoTrue may send someone after an email link (`redirectTo`). It must
// be on the allow-list exactly: `<SITE_URL>/auth/confirm`.
export function emailLinkRedirect(siteUrl: string): string {
  return new URL(EMAIL_CONFIRM_PATH, siteUrl).toString();
}

// The canonical site: PUBLIC_SITE_URL when set, else the current origin
// (a dev setup without it). The email itself always uses GoTrue's SITE_URL.
export function canonicalSiteUrl(configured: string | undefined, currentOrigin: string): string {
  return configured || currentOrigin;
}

// Which magic-link request failures the form may show. Only a network error
// or a server error (5xx): those say nothing about the address. Every other
// answer (no account, signups off, the per-address rate limit an existing
// account hits, ...) is shown as the same "if that email has an account"
// message, so the form never tells a visitor whether an address exists.
export function revealsMagicLinkError(error: { status?: number; name?: string }): boolean {
  if (error.name === 'AuthRetryableFetchError') return true;
  return error.status === undefined || error.status === 0 || error.status >= 500;
}

export interface ConfirmProfile extends CompletionFields {
  is_active: boolean;
  must_change_password: boolean;
}

export interface ConfirmOutcome {
  // Where to send the browser.
  location: string;
  // Whether the session the link produced may be kept (cookies written).
  keepSession: boolean;
}

const refused = (location: string): ConfirmOutcome => ({ location, keepSession: false });

export const INVALID_LINK_OUTCOME = refused(loginPathFor(LINK_INVALID));

// Decides the landing page once the token verified for a user whose profile
// is `profile` (null: no profile row).
export function confirmOutcome(profile: ConfirmProfile | null, mode: ClientSignInMode): ConfirmOutcome {
  if (!profile) return refused(loginPathFor(NO_ACCOUNT));
  if (!profile.is_active) return refused(loginPathFor(ACCOUNT_DEACTIVATED));
  const home = homeFor({
    role: profile.role,
    profileComplete: isProfileComplete(profile),
    mustChangePassword: mustChangePasswordNow(profile, mode),
  });
  return { location: home, keepSession: true };
}

// The access token hook refuses a deactivated account with this message
// (migration 20261116170000), so verifying its link fails: say why.
export const HOOK_DEACTIVATED_MESSAGE = 'This account is deactivated';

export type VerifyResult = { ok: true; userId: string } | { ok: false; errorMessage: string | null };

// Where a failed verification sends the visitor.
export function verifyFailureOutcome(errorMessage: string | null): ConfirmOutcome {
  return errorMessage === HOOK_DEACTIVATED_MESSAGE ? refused(loginPathFor(ACCOUNT_DEACTIVATED)) : INVALID_LINK_OUTCOME;
}

export interface ConfirmDeps {
  // Verifies the token: the signed-in user's id, or why it failed.
  verify: (token: EmailLinkToken) => Promise<VerifyResult>;
  loadProfile: (userId: string) => Promise<ConfirmProfile | null>;
  mode: ClientSignInMode;
  // Recovery links only: sets must_change_password (and audits it), so the
  // account step makes them choose a new password before anything else.
  requirePasswordChange: (userId: string) => Promise<void>;
}

// A recovery link signs in, then holds the user on the new-password step
// (/auth/signup). Someone without a password (a client in email_link mode)
// never gets this email; a link that arrives anyway is refused.
async function confirmRecovery(profile: ConfirmProfile, userId: string, deps: ConfirmDeps): Promise<ConfirmOutcome> {
  if (!usesPassword(profile.role, deps.mode)) return INVALID_LINK_OUTCOME;
  await deps.requirePasswordChange(userId);
  return confirmOutcome({ ...profile, must_change_password: true }, deps.mode);
}

// The whole /auth/confirm decision, with the I/O passed in.
export async function confirmEmailLink(params: URLSearchParams, deps: ConfirmDeps): Promise<ConfirmOutcome> {
  const token = parseEmailLink(params);
  if (!token) return INVALID_LINK_OUTCOME;
  const verified = await deps.verify(token);
  if (!verified.ok) return verifyFailureOutcome(verified.errorMessage);
  const profile = await deps.loadProfile(verified.userId);
  if (token.type === 'recovery' && profile?.is_active) return confirmRecovery(profile, verified.userId, deps);
  return confirmOutcome(profile, deps.mode);
}
