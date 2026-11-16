import { describe, it, expect, vi, beforeEach } from 'vitest';

const { getUser, resetUserPassword, getClientSignInMode } = vi.hoisted(() => ({
  getUser: vi.fn(),
  resetUserPassword: vi.fn(),
  getClientSignInMode: vi.fn(),
}));
vi.mock('@/lib/users/userService', () => ({ getUser, resetUserPassword }));
vi.mock('@/lib/auth/clientSignInModeStore', () => ({ getClientSignInMode }));

import { POST } from '@/pages/api/users/[id]/password';

const ID = '11111111-1111-4111-8111-111111111111';
const admin = { id: 'admin-1', email: 'a@qp.local', role: 'admin', profileComplete: true, mustChangePassword: false };
const ctx = (user: unknown, body: unknown, id = ID) =>
  ({
    params: { id },
    locals: { user },
    request: new Request('http://localhost/api/users/x/password', { method: 'POST', body: JSON.stringify(body) }),
  }) as any;

describe('POST /api/users/:id/password', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getClientSignInMode.mockResolvedValue('password');
    getUser.mockResolvedValue({ id: ID, role: 'client' });
  });

  it('is admin-only', async () => {
    expect((await POST(ctx(null, {}))).status).toBe(401);
    expect((await POST(ctx({ ...admin, role: 'developer' }, {}))).status).toBe(403);
  });

  it('validates the id and the password strength', async () => {
    expect((await POST(ctx(admin, { password: 'Temp-Pass-123!' }, 'nope'))).status).toBe(400);
    const weak = await POST(ctx(admin, { password: 'short' }));
    expect(weak.status).toBe(400);
    expect(await weak.json()).toEqual({ error: 'Password must be at least 12 characters' });
  });

  it('returns 404 for an unknown user', async () => {
    getUser.mockResolvedValue(null);
    expect((await POST(ctx(admin, { password: 'Temp-Pass-123!' }))).status).toBe(404);
  });

  it('refuses a client in email_link mode', async () => {
    getClientSignInMode.mockResolvedValue('email_link');
    const response = await POST(ctx(admin, { password: 'Temp-Pass-123!' }));
    expect(response.status).toBe(400);
    expect(resetUserPassword).not.toHaveBeenCalled();
  });

  it('sets the temporary password and records who did it', async () => {
    const response = await POST(ctx(admin, { password: 'Temp-Pass-123!' }));
    expect(response.status).toBe(200);
    expect(resetUserPassword).toHaveBeenCalledWith({ userId: ID, password: 'Temp-Pass-123!', actorId: 'admin-1' });
  });

  it('returns 500 without leaking details when the reset fails', async () => {
    resetUserPassword.mockRejectedValue(new Error('auth down: secret'));
    const response = await POST(ctx(admin, { password: 'Temp-Pass-123!' }));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('secret');
  });
});
