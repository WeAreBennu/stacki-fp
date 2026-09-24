import { describe, it, expect, vi, beforeEach } from 'vitest';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { redirectAfterSignIn } from '@/lib/auth/redirectAfterSignIn';

const me = (body: object) => ({ ok: true, json: async () => body });

describe('redirectAfterSignIn', () => {
  beforeEach(() => vi.clearAllMocks());

  it('sends a new client to the account page', async () => {
    authFetch.mockResolvedValue(me({ role: 'client', profileComplete: false }));
    expect(await redirectAfterSignIn()).toBe('/auth/signup');
    expect(authFetch).toHaveBeenCalledWith('/api/auth/me');
  });

  it('sends a client with a completed account to /forms', async () => {
    authFetch.mockResolvedValue(me({ role: 'client', profileComplete: true }));
    expect(await redirectAfterSignIn()).toBe('/forms');
  });

  it('sends staff to user management', async () => {
    authFetch.mockResolvedValue(me({ role: 'admin', profileComplete: true }));
    expect(await redirectAfterSignIn()).toBe('/admin/users');
  });

  it('returns null when the account cannot be verified (deactivated, missing profile)', async () => {
    authFetch.mockResolvedValue({ ok: false, json: async () => ({}) });
    expect(await redirectAfterSignIn()).toBeNull();
  });
});
