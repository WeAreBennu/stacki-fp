import { describe, it, expect, vi, beforeEach } from 'vitest';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { redirectAfterSignIn } from '@/lib/auth/redirectAfterSignIn';

const me = (body: object) => ({ ok: true, status: 200, json: async () => body });

describe('redirectAfterSignIn', () => {
  beforeEach(() => vi.clearAllMocks());

  it('sends a new client to the account page', async () => {
    authFetch.mockResolvedValue(me({ role: 'client', profileComplete: false }));
    expect(await redirectAfterSignIn()).toEqual({ ok: true, destination: '/auth/signup' });
    expect(authFetch).toHaveBeenCalledWith('/api/auth/me');
  });

  it('sends a client with a completed account to /forms', async () => {
    authFetch.mockResolvedValue(me({ role: 'client', profileComplete: true }));
    expect(await redirectAfterSignIn()).toEqual({ ok: true, destination: '/forms' });
  });

  it('sends staff to user management', async () => {
    authFetch.mockResolvedValue(me({ role: 'admin', profileComplete: true }));
    expect(await redirectAfterSignIn()).toEqual({ ok: true, destination: '/admin/users' });
  });

  it('reports a deactivated account distinctly from any other failure', async () => {
    authFetch.mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ error: 'Account is deactivated', code: 'account_deactivated' }),
    });
    expect(await redirectAfterSignIn()).toEqual({ ok: false, reason: 'deactivated' });
  });

  it('reports a client password session as not allowed', async () => {
    authFetch.mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ error: 'Clients sign in with the email link.', code: 'password_not_allowed' }),
    });
    expect(await redirectAfterSignIn()).toEqual({ ok: false, reason: 'password_not_allowed' });
  });

  it('reports an unverified account for a missing profile, bad token, or outage', async () => {
    authFetch.mockResolvedValue({ ok: false, status: 401, json: async () => ({}) });
    expect(await redirectAfterSignIn()).toEqual({ ok: false, reason: 'unverified' });
  });

  it('reports an unverified account for a 403 without the deactivated code', async () => {
    authFetch.mockResolvedValue({ ok: false, status: 403, json: async () => ({ error: 'Forbidden' }) });
    expect(await redirectAfterSignIn()).toEqual({ ok: false, reason: 'unverified' });
  });

  it('reports an unverified account for a 403 with a body that is not JSON', async () => {
    authFetch.mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => {
        throw new SyntaxError('bad json');
      },
    });
    expect(await redirectAfterSignIn()).toEqual({ ok: false, reason: 'unverified' });
  });
});
