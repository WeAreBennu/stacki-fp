import { describe, it, expect } from 'vitest';
import { GET } from '@/pages/api/auth/me';

function ctx(user: any, accountInactive = false) {
  return { locals: { user, accountInactive } } as any;
}

describe('GET /api/auth/me', () => {
  it('returns 403 with a distinct code when a client used a password', async () => {
    const response = await GET({ locals: { user: null, accountInactive: false, passwordBlocked: true } } as any);

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: 'Clients sign in with the email link.',
      code: 'password_not_allowed',
    });
  });

  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it("returns the caller's own identity for any authenticated role", async () => {
    const user = { id: '1', email: 'client@example.com', role: 'client' };
    const response = await GET(ctx(user));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(user);
  });

  it('returns 403 with a distinct code when the account is deactivated', async () => {
    const response = await GET(ctx(null, true));

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'Account is deactivated', code: 'account_deactivated' });
  });
});
