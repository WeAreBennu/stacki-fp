import { describe, it, expect, vi } from 'vitest';
import {
  canonicalSiteUrl,
  confirmEmailLink,
  confirmOutcome,
  emailLinkRedirect,
  interstitialHeading,
  revealsMagicLinkError,
  isSameOriginPost,
  parseEmailLink,
  siteOriginsFor,
  verifyFailureOutcome,
  type ConfirmProfile,
} from '@/lib/auth/emailLink';

const HASH = 'a'.repeat(56);
const params = (query: string) => new URLSearchParams(query);

describe('interstitialHeading', () => {
  it('names the action from the link type alone', () => {
    expect(interstitialHeading('invite')).toBe('Accept your invite to the QP Build Sheet Portal');
    expect(interstitialHeading('magiclink')).toBe('Sign in to the QP Build Sheet Portal');
    expect(interstitialHeading('recovery')).toBe('Reset your QP Build Sheet Portal password');
  });
});

describe('isSameOriginPost', () => {
  const site = ['http://localhost:4321', 'https://portal.example.com'];

  it('accepts Sec-Fetch-Site: same-origin', () => {
    expect(isSameOriginPost({ origin: null, secFetchSite: 'same-origin' }, site)).toBe(true);
  });

  it('accepts an Origin that is one of the site origins', () => {
    expect(isSameOriginPost({ origin: 'https://portal.example.com', secFetchSite: null }, site)).toBe(true);
  });

  it.each([
    [{ origin: 'https://evil.example', secFetchSite: 'cross-site' }],
    [{ origin: 'https://evil.example', secFetchSite: 'same-site' }],
    [{ origin: 'null', secFetchSite: null }],
    [{ origin: null, secFetchSite: null }],
    [{ origin: null, secFetchSite: 'none' }],
  ])('refuses %o', (headers) => {
    expect(isSameOriginPost(headers, site)).toBe(false);
  });
});

describe('siteOriginsFor', () => {
  it('is the request origin, plus the configured site origin when set', () => {
    expect(siteOriginsFor('http://localhost:4321/auth/confirm', undefined)).toEqual(['http://localhost:4321']);
    expect(siteOriginsFor('http://10.0.0.2:8787/auth/confirm', 'https://portal.example.com/')).toEqual([
      'http://10.0.0.2:8787',
      'https://portal.example.com',
    ]);
  });
});

const client = (overrides: Partial<ConfirmProfile> = {}): ConfirmProfile => ({
  role: 'client',
  is_active: true,
  first_name: 'Ada',
  last_name: 'Lovelace',
  company_name: 'Acme',
  must_change_password: false,
  ...overrides,
});

describe('parseEmailLink', () => {
  it.each(['invite', 'magiclink', 'recovery'])('accepts a token hash with type=%s', (type) => {
    expect(parseEmailLink(params(`token_hash=${HASH}&type=${type}`))).toEqual({ tokenHash: HASH, type });
  });

  it('accepts a PKCE-prefixed token hash', () => {
    expect(parseEmailLink(params(`token_hash=pkce_${HASH}&type=magiclink`))?.tokenHash).toBe(`pkce_${HASH}`);
  });

  it.each([
    ['no token', 'type=invite'],
    ['an empty token', 'token_hash=&type=invite'],
    ['no type', `token_hash=${HASH}`],
    ['an unknown type', `token_hash=${HASH}&type=signup`],
    ['a token with odd characters', 'token_hash=abc%3Cscript%3E&type=invite'],
    ['an over-long token', `token_hash=${'a'.repeat(257)}&type=invite`],
  ])('refuses %s', (_label, query) => {
    expect(parseEmailLink(params(query))).toBeNull();
  });
});

describe('emailLinkRedirect / canonicalSiteUrl', () => {
  it('points at /auth/confirm on the site', () => {
    expect(emailLinkRedirect('https://portal.example.com')).toBe('https://portal.example.com/auth/confirm');
    expect(emailLinkRedirect('https://portal.example.com/some/path')).toBe('https://portal.example.com/auth/confirm');
  });

  it('prefers the configured site URL over the current origin', () => {
    expect(canonicalSiteUrl('https://portal.example.com', 'http://localhost:4321')).toBe('https://portal.example.com');
    expect(canonicalSiteUrl(undefined, 'http://localhost:4321')).toBe('http://localhost:4321');
    expect(canonicalSiteUrl('', 'http://localhost:4321')).toBe('http://localhost:4321');
  });
});

describe('revealsMagicLinkError', () => {
  it.each([
    ['no account', { status: 422, name: 'AuthApiError' }],
    ['signups disabled', { status: 422, name: 'AuthApiError' }],
    ['the per-address rate limit', { status: 429, name: 'AuthApiError' }],
    ['a bad request', { status: 400, name: 'AuthApiError' }],
  ])('hides %s behind the generic answer', (_label, error) => {
    expect(revealsMagicLinkError(error)).toBe(false);
  });

  it.each([
    ['a network error', { status: 0, name: 'AuthRetryableFetchError' }],
    ['a retryable gateway error', { status: 503, name: 'AuthRetryableFetchError' }],
    ['a server error', { status: 500, name: 'AuthApiError' }],
    ['an error without a status', { name: 'AuthUnknownError' }],
  ])('shows %s', (_label, error) => {
    expect(revealsMagicLinkError(error)).toBe(true);
  });
});

describe('confirmOutcome', () => {
  it('sends a complete client to the build sheets and keeps the session', () => {
    expect(confirmOutcome(client(), 'email_link')).toEqual({ location: '/forms', keepSession: true });
  });

  it('sends a new (incomplete) client to the account page', () => {
    expect(confirmOutcome(client({ first_name: null }), 'email_link')).toEqual({ location: '/auth/signup', keepSession: true });
  });

  it.each([
    ['admin', '/admin/users'],
    ['developer', '/admin'],
  ] as const)('sends %s to their staff home', (role, home) => {
    expect(confirmOutcome(client({ role }), 'email_link')).toEqual({ location: home, keepSession: true });
  });

  it('refuses a deactivated account without a session', () => {
    expect(confirmOutcome(client({ is_active: false }), 'email_link')).toEqual({
      location: '/auth/login?reason=account_deactivated',
      keepSession: false,
    });
  });

  it('sends someone whose password an admin set to the account page, unless they have no password', () => {
    const flagged = { must_change_password: true };
    expect(confirmOutcome(client({ ...flagged, role: 'admin' }), 'email_link').location).toBe('/auth/signup');
    expect(confirmOutcome(client(flagged), 'password').location).toBe('/auth/signup');
    // A client in email_link mode has no password to change.
    expect(confirmOutcome(client(flagged), 'email_link').location).toBe('/forms');
  });

  it('refuses a user with no profile', () => {
    expect(confirmOutcome(null, 'email_link')).toEqual({ location: '/auth/login?reason=no_account', keepSession: false });
  });
});

describe('verifyFailureOutcome', () => {
  it('names a deactivated account when the hook refused it', () => {
    expect(verifyFailureOutcome('This account is deactivated')).toEqual({
      location: '/auth/login?reason=account_deactivated',
      keepSession: false,
    });
  });

  it('treats anything else as an invalid link', () => {
    expect(verifyFailureOutcome('Email link is invalid or has expired').location).toBe('/auth/login?reason=link_invalid');
    expect(verifyFailureOutcome(null).location).toBe('/auth/login?reason=link_invalid');
  });
});

describe('confirmEmailLink', () => {
  const invalid = { location: '/auth/login?reason=link_invalid', keepSession: false };

  it('does not call GoTrue for a malformed link', async () => {
    const verify = vi.fn();
    expect(await confirmEmailLink(params('type=invite'), { verify, loadProfile: vi.fn(), mode: 'email_link', requirePasswordChange: vi.fn() })).toEqual(invalid);
    expect(verify).not.toHaveBeenCalled();
  });

  it('refuses an invalid, expired or reused token', async () => {
    const loadProfile = vi.fn();
    const outcome = await confirmEmailLink(params(`token_hash=${HASH}&type=magiclink`), {
      verify: vi.fn().mockResolvedValue({ ok: false, errorMessage: 'Email link is invalid or has expired' }),
      loadProfile,
      mode: 'email_link',
      requirePasswordChange: vi.fn(),
    });
    expect(outcome).toEqual(invalid);
    expect(loadProfile).not.toHaveBeenCalled();
  });

  it('verifies the token, then decides from the profile of the user it signed in', async () => {
    const verify = vi.fn().mockResolvedValue({ ok: true, userId: 'user-1' });
    const loadProfile = vi.fn().mockResolvedValue(client({ first_name: null }));

    const outcome = await confirmEmailLink(params(`token_hash=${HASH}&type=invite`), { verify, loadProfile, mode: 'email_link', requirePasswordChange: vi.fn() });

    expect(verify).toHaveBeenCalledWith({ tokenHash: HASH, type: 'invite' });
    expect(loadProfile).toHaveBeenCalledWith('user-1');
    expect(outcome).toEqual({ location: '/auth/signup', keepSession: true });
  });
});

describe('confirmEmailLink with a password recovery link', () => {
  const recovery = params(`token_hash=${HASH}&type=recovery`);
  const run = (profile: ConfirmProfile | null, mode: 'password' | 'email_link' = 'password') => {
    const requirePasswordChange = vi.fn().mockResolvedValue(undefined);
    const deps = { verify: vi.fn().mockResolvedValue({ ok: true, userId: 'user-1' }), loadProfile: vi.fn().mockResolvedValue(profile), mode, requirePasswordChange };
    return { requirePasswordChange, outcome: confirmEmailLink(recovery, deps) };
  };

  it('flags the account to choose a new password and sends it to that step, keeping the session', async () => {
    const { requirePasswordChange, outcome } = run(client());
    expect(await outcome).toEqual({ location: '/auth/signup', keepSession: true });
    expect(requirePasswordChange).toHaveBeenCalledWith('user-1');
  });

  it('works for staff in email_link mode too', async () => {
    const { outcome } = run(client({ role: 'admin' }), 'email_link');
    expect(await outcome).toEqual({ location: '/auth/signup', keepSession: true });
  });

  it('refuses a client who has no password in email_link mode, without flagging anything', async () => {
    const { requirePasswordChange, outcome } = run(client(), 'email_link');
    expect(await outcome).toEqual({ location: '/auth/login?reason=link_invalid', keepSession: false });
    expect(requirePasswordChange).not.toHaveBeenCalled();
  });

  it.each([
    ['no profile', null, '/auth/login?reason=no_account'],
    ['a deactivated account', client({ is_active: false }), '/auth/login?reason=account_deactivated'],
  ])('refuses %s like any other link', async (_label, profile, location) => {
    const { requirePasswordChange, outcome } = run(profile);
    expect(await outcome).toEqual({ location, keepSession: false });
    expect(requirePasswordChange).not.toHaveBeenCalled();
  });
});
