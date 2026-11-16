import { describe, it, expect, vi, beforeEach } from 'vitest';

const { verifyOtp, getUser, sessionCookieWrites } = vi.hoisted(() => ({
  verifyOtp: vi.fn(),
  getUser: vi.fn(),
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
vi.mock('@/lib/auth/clientSignInModeStore', () => ({ getClientSignInMode: async () => 'email_link' }));

import { GET } from '@/pages/auth/confirm';
import { GET as legacyCallback } from '@/pages/auth/callback';

const HASH = 'b'.repeat(56);

function ctx(query: string) {
  const url = new URL(`http://localhost:4321/auth/confirm${query}`);
  const cookies = { set: vi.fn() };
  const redirect = vi.fn((location: string) => new Response(null, { status: 302, headers: { Location: location } }));
  return { context: { request: new Request(url), url, cookies, redirect } as any, cookies, redirect };
}

const signedIn = { data: { user: { id: 'u1' }, session: { access_token: 't' } }, error: null };
const activeClient = { id: 'u1', role: 'client', is_active: true, first_name: null, last_name: null, company_name: 'Acme', must_change_password: false };

describe('GET /auth/confirm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionCookieWrites.length = 0;
    sessionCookieWrites.push(['sb-localhost-auth-token', 'base64-session', { path: '/' }]);
  });

  it('verifies an invite, writes the session cookies and opens the account page', async () => {
    verifyOtp.mockResolvedValue(signedIn);
    getUser.mockResolvedValue(activeClient);
    const { context, cookies, redirect } = ctx(`?token_hash=${HASH}&type=invite`);

    await GET(context);

    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: HASH, type: 'invite' });
    expect(cookies.set).toHaveBeenCalledWith('sb-localhost-auth-token', 'base64-session', { path: '/' });
    expect(redirect).toHaveBeenCalledWith('/auth/signup');
  });

  it('sends an invalid or reused token to login with no session', async () => {
    verifyOtp.mockResolvedValue({ data: { user: null, session: null }, error: { message: 'Email link is invalid or has expired' } });
    const { context, cookies, redirect } = ctx(`?token_hash=${HASH}&type=magiclink`);

    await GET(context);

    expect(cookies.set).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith('/auth/login?reason=link_invalid');
  });

  it('treats a verified response without a session as invalid', async () => {
    verifyOtp.mockResolvedValue({ data: { user: { id: 'u1' }, session: null }, error: null });
    const { context, redirect } = ctx(`?token_hash=${HASH}&type=magiclink`);

    await GET(context);

    expect(getUser).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith('/auth/login?reason=link_invalid');
  });

  it('treats a session without a user as invalid', async () => {
    verifyOtp.mockResolvedValue({ data: { user: null, session: { access_token: 't' } }, error: null });
    const { context, redirect } = ctx(`?token_hash=${HASH}&type=magiclink`);

    await GET(context);

    expect(redirect).toHaveBeenCalledWith('/auth/login?reason=link_invalid');
  });

  it('drops the session of a deactivated account', async () => {
    verifyOtp.mockResolvedValue(signedIn);
    getUser.mockResolvedValue({ ...activeClient, is_active: false });
    const { context, cookies, redirect } = ctx(`?token_hash=${HASH}&type=magiclink`);

    await GET(context);

    expect(cookies.set).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith('/auth/login?reason=account_deactivated');
  });

  it('refuses an unknown type without calling GoTrue', async () => {
    const { context, redirect } = ctx(`?token_hash=${HASH}&type=recovery`);

    await GET(context);

    expect(verifyOtp).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith('/auth/login?reason=link_invalid');
  });

  it('redirects to login on an outage instead of failing', async () => {
    verifyOtp.mockResolvedValue(signedIn);
    getUser.mockRejectedValue(new Error('db down'));
    const { context, cookies, redirect } = ctx(`?token_hash=${HASH}&type=magiclink`);

    await GET(context);

    expect(cookies.set).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith('/auth/login?reason=link_invalid');
  });
});

describe('GET /auth/callback (old links)', () => {
  it('asks for a new link', () => {
    const { context, redirect } = ctx('?code=old');
    legacyCallback(context);
    expect(redirect).toHaveBeenCalledWith('/auth/login?reason=link_invalid');
  });
});
