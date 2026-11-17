import { describe, it, expect, vi, beforeEach } from 'vitest';

const { createServerClient, getSession } = vi.hoisted(() => {
  const getSession = vi.fn();
  return { getSession, createServerClient: vi.fn(() => ({ auth: { getSession } })) };
});
vi.mock('@supabase/ssr', async (original) => ({ ...(await original<object>()), createServerClient }));

import { createSessionClient, requestAccessToken } from '@/lib/auth/sessionClient';

type CookieMethods = {
  getAll: () => { name: string; value: string }[];
  setAll: (list: { name: string; value: string; options: Record<string, unknown> }[]) => void;
};
const cookieMethods = () => (createServerClient.mock.calls.at(-1) as unknown as [string, string, { cookies: CookieMethods }])[2].cookies;

describe('createSessionClient', () => {
  const set = vi.fn();
  beforeEach(() => {
    createServerClient.mockClear();
    set.mockClear();
  });

  it('creates an anon-key server client', () => {
    createSessionClient(new Request('http://localhost/'), { set });
    const [url, key] = createServerClient.mock.calls[0] as unknown as [string, string];
    expect(url).toBe(import.meta.env.PUBLIC_SUPABASE_URL);
    expect(key).toBe(import.meta.env.PUBLIC_SUPABASE_ANON_KEY);
  });

  it('reads the session from the request Cookie header', () => {
    // A fetch Request drops `cookie` (a forbidden header in the DOM); Astro's
    // server-side request carries it, so build the shape it actually has.
    const request = { url: 'http://localhost/', headers: new Headers({ cookie: 'sb-localhost-auth-token=abc; other=1' }) };
    createSessionClient(request as Request, { set });
    expect(cookieMethods().getAll()).toEqual([
      { name: 'sb-localhost-auth-token', value: 'abc' },
      { name: 'other', value: '1' },
    ]);
  });

  it('decodes percent-encoded values, keeps malformed ones raw, and skips junk parts', () => {
    const request = { url: 'http://localhost/', headers: new Headers({ cookie: 'a=x%20y; b=%E0%A4%A; junk; c=1=2' }) };
    createSessionClient(request as Request, { set });
    expect(cookieMethods().getAll()).toEqual([
      { name: 'a', value: 'x y' },
      { name: 'b', value: '%E0%A4%A' },
      { name: 'c', value: '1=2' },
    ]);
  });

  it('returns no cookies when the request has none', () => {
    createSessionClient(new Request('http://localhost/'), { set });
    expect(cookieMethods().getAll()).toEqual([]);
  });

  it('writes refreshed session cookies back to the response', () => {
    createSessionClient(new Request('http://localhost/'), { set });
    cookieMethods().setAll([{ name: 'sb-x', value: 'v', options: { path: '/', sameSite: 'lax', maxAge: 10 } }]);
    expect(set).toHaveBeenCalledWith('sb-x', 'v', { path: '/', sameSite: 'lax', maxAge: 10, secure: false });
  });

  it('requestAccessToken prefers the Bearer header', async () => {
    const request = { url: 'http://localhost/', headers: new Headers({ authorization: 'Bearer abc' }) };
    expect(await requestAccessToken(request as Request, { set })).toBe('abc');
    expect(getSession).not.toHaveBeenCalled();
  });

  it('requestAccessToken falls back to the session cookie, or null', async () => {
    getSession.mockResolvedValueOnce({ data: { session: { access_token: 'from-cookie' } } });
    expect(await requestAccessToken(new Request('http://localhost/'), { set })).toBe('from-cookie');
    getSession.mockResolvedValueOnce({ data: { session: null } });
    expect(await requestAccessToken(new Request('http://localhost/'), { set })).toBeNull();
  });

  it('marks cookies Secure on https', () => {
    createSessionClient(new Request('https://portal.example.com/'), { set });
    cookieMethods().setAll([{ name: 'sb-x', value: 'v', options: { path: '/' } }]);
    expect(set).toHaveBeenCalledWith('sb-x', 'v', { path: '/', secure: true });
  });
});
