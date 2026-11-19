import { describe, it, expect, vi, beforeEach } from 'vitest';

const { verifyOtp, getUser, requirePasswordChange, sessionCookieWrites } = vi.hoisted(() => ({
  verifyOtp: vi.fn(),
  getUser: vi.fn(),
  requirePasswordChange: vi.fn(),
  sessionCookieWrites: [] as [string, string, Record<string, unknown>][],
}));

vi.mock('@/lib/auth/sessionClient', () => ({
  createSessionClient: (_request: Request, writer: { set: (n: string, v: string, o: Record<string, unknown>) => void }) => ({
    auth: {
      verifyOtp: async (params: unknown) => {
        const result = await verifyOtp(params);
        // What @supabase/ssr does on SIGNED_IN: write the session cookies.
        if (result.data?.session) for (const c of sessionCookieWrites) writer.set(...c);
        return result;
      },
    },
  }),
}));
vi.mock('@/lib/users/userService', () => ({ getUser }));
vi.mock('@/lib/users/requirePasswordChange', () => ({ requirePasswordChange }));
vi.mock('@/lib/auth/clientSignInModeStore', () => ({ getClientSignInMode: async () => 'email_link' }));

import { handleConfirmPost } from '@/lib/auth/confirmRoute';
import { GET as legacyCallback } from '@/pages/auth/callback';

const HASH = 'b'.repeat(56);
const SITE = 'http://localhost:4321';

// A POST from the interstitial's form. Headers default to a same-site browser
// POST. Built as a plain object: the DOM Request drops `Origin` and `Sec-*`
// (forbidden headers), which Astro's server-side request carries.
function postWith(form: FormData, headers: Record<string, string>) {
  return { url: `${SITE}/auth/confirm`, headers: new Headers(headers), formData: async () => form } as unknown as Request;
}
function post(fields: Record<string, string>, headers: Record<string, string> = { origin: SITE }) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  return postWith(form, headers);
}
const invite = { token_hash: HASH, type: 'invite' };
const magic = { token_hash: HASH, type: 'magiclink' };

const signedIn = { data: { user: { id: 'u1' }, session: { access_token: 't' } }, error: null };
const activeClient = {
  id: 'u1', role: 'client', is_active: true, first_name: null, last_name: null, company_name: 'Acme', must_change_password: false,
};

describe('handleConfirmPost (POST /auth/confirm)', () => {
  const cookies = { set: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    sessionCookieWrites.length = 0;
    sessionCookieWrites.push(['sb-localhost-auth-token', 'base64-session', { path: '/' }]);
  });

  it('verifies an invite, writes the session cookies and opens the account page', async () => {
    verifyOtp.mockResolvedValue(signedIn);
    getUser.mockResolvedValue(activeClient);

    expect(await handleConfirmPost(post(invite), cookies)).toBe('/auth/signup');
    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: HASH, type: 'invite' });
    expect(cookies.set).toHaveBeenCalledWith('sb-localhost-auth-token', 'base64-session', { path: '/' });
  });

  it('accepts Sec-Fetch-Site: same-origin without an Origin header', async () => {
    verifyOtp.mockResolvedValue(signedIn);
    getUser.mockResolvedValue({ ...activeClient, first_name: 'A', last_name: 'B' });
    expect(await handleConfirmPost(post(magic, { 'sec-fetch-site': 'same-origin' }), cookies)).toBe('/forms');
  });

  it('accepts the canonical site origin from PUBLIC_SITE_URL', async () => {
    vi.stubEnv('PUBLIC_SITE_URL', 'https://portal.example.com');
    verifyOtp.mockResolvedValue(signedIn);
    getUser.mockResolvedValue(activeClient);
    expect(await handleConfirmPost(post(invite, { origin: 'https://portal.example.com' }), cookies)).toBe('/auth/signup');
  });

  it.each([
    ['another site', { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site' }],
    ['an opaque origin', { origin: 'null' }],
    ['no origin headers at all', {}],
  ])('refuses a POST from %s without touching the token', async (_label, headers) => {
    expect(await handleConfirmPost(post(magic, headers as Record<string, string>), cookies)).toBe('/auth/login?reason=link_invalid');
    expect(verifyOtp).not.toHaveBeenCalled();
    expect(cookies.set).not.toHaveBeenCalled();
  });

  it('sends an invalid or reused token to login with no session', async () => {
    verifyOtp.mockResolvedValue({ data: { user: null, session: null }, error: { message: 'Email link is invalid or has expired' } });
    expect(await handleConfirmPost(post(magic), cookies)).toBe('/auth/login?reason=link_invalid');
    expect(cookies.set).not.toHaveBeenCalled();
  });

  it('treats a verified response without a session, or without a user, as invalid', async () => {
    verifyOtp.mockResolvedValueOnce({ data: { user: { id: 'u1' }, session: null }, error: null });
    expect(await handleConfirmPost(post(magic), cookies)).toBe('/auth/login?reason=link_invalid');
    verifyOtp.mockResolvedValueOnce({ data: { user: null, session: { access_token: 't' } }, error: null });
    expect(await handleConfirmPost(post(magic), cookies)).toBe('/auth/login?reason=link_invalid');
    expect(getUser).not.toHaveBeenCalled();
  });

  it('names a deactivated account when the access token hook refused it', async () => {
    verifyOtp.mockResolvedValue({ data: { user: null, session: null }, error: { message: 'This account is deactivated' } });
    expect(await handleConfirmPost(post(magic), cookies)).toBe('/auth/login?reason=account_deactivated');
    expect(cookies.set).not.toHaveBeenCalled();
  });

  it('drops the session of a deactivated account', async () => {
    verifyOtp.mockResolvedValue(signedIn);
    getUser.mockResolvedValue({ ...activeClient, is_active: false });
    expect(await handleConfirmPost(post(magic), cookies)).toBe('/auth/login?reason=account_deactivated');
    expect(cookies.set).not.toHaveBeenCalled();
  });

  it('refuses an unknown type, and ignores non-text fields, without calling GoTrue', async () => {
    expect(await handleConfirmPost(post({ token_hash: HASH, type: 'signup' }), cookies)).toBe('/auth/login?reason=link_invalid');

    const form = new FormData();
    form.set('token_hash', new Blob(['x']));
    form.set('type', 'magiclink');
    expect(await handleConfirmPost(postWith(form, { origin: SITE }), cookies)).toBe('/auth/login?reason=link_invalid');
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it('a recovery link signs staff in and holds them on the new-password step', async () => {
    verifyOtp.mockResolvedValue(signedIn);
    getUser.mockResolvedValue({ ...activeClient, role: 'admin' });
    expect(await handleConfirmPost(post({ token_hash: HASH, type: 'recovery' }), cookies)).toBe('/auth/signup');
    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: HASH, type: 'recovery' });
    expect(requirePasswordChange).toHaveBeenCalledWith('u1');
    expect(cookies.set).toHaveBeenCalled();
  });

  it('a recovery link for a client without a password (email_link mode) keeps no session', async () => {
    verifyOtp.mockResolvedValue(signedIn);
    getUser.mockResolvedValue(activeClient);
    expect(await handleConfirmPost(post({ token_hash: HASH, type: 'recovery' }), cookies)).toBe('/auth/login?reason=link_invalid');
    expect(requirePasswordChange).not.toHaveBeenCalled();
    expect(cookies.set).not.toHaveBeenCalled();
  });

  it('redirects to login on an outage instead of failing', async () => {
    verifyOtp.mockResolvedValue(signedIn);
    getUser.mockRejectedValue(new Error('db down'));
    expect(await handleConfirmPost(post(magic), cookies)).toBe('/auth/login?reason=link_invalid');
    expect(cookies.set).not.toHaveBeenCalled();
  });
});

describe('GET /auth/callback (old links)', () => {
  it('asks for a new link', () => {
    const redirect = vi.fn();
    legacyCallback({ redirect } as any);
    expect(redirect).toHaveBeenCalledWith('/auth/login?reason=link_invalid');
  });
});
