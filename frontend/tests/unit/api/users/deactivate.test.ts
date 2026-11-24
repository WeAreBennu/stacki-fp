import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/users/userService', () => ({
  deactivateUser: vi.fn(),
}));

import { POST } from '@/pages/api/users/[id]/deactivate';
import { deactivateUser } from '@/lib/users/userService';

function ctx(user: any) {
  return {
    locals: { user },
    params: { id: '123e4567-e89b-12d3-a456-426614174000' },
  } as any;
}

describe('POST /api/users/[id]/deactivate', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await POST(ctx(null))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await POST(ctx({ id: '1', email: 'a@b.com', role: 'client' }))).status).toBe(403);
  });

  it('returns 403 for a developer: only admins manage users', async () => {
    vi.mocked(deactivateUser).mockClear();
    expect((await POST(ctx({ id: '1', email: 'a@b.com', role: 'developer' }))).status).toBe(403);
    expect(deactivateUser).not.toHaveBeenCalled();
  });

  it('deactivates the user for an admin, as that admin', async () => {
    vi.mocked(deactivateUser).mockResolvedValue({ ok: true, user: { id: '1', is_active: false } } as any);
    const response = await POST(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: '1', is_active: false });
    expect(deactivateUser).toHaveBeenCalledWith('123e4567-e89b-12d3-a456-426614174000', '1');
  });

  it('returns 404 when the user does not exist', async () => {
    vi.mocked(deactivateUser).mockResolvedValue({ ok: false, reason: 'not_found' });
    expect((await POST(ctx({ id: '1', email: 'a@b.com', role: 'admin' }))).status).toBe(404);
  });
});

describe('POST /api/users/[id]/deactivate on your own account', () => {
  it('refuses with 400 and does not deactivate', async () => {
    vi.mocked(deactivateUser).mockClear();
    const self = { id: '123e4567-e89b-12d3-a456-426614174000', email: 'a@b.com', role: 'admin' };
    const response = await POST(ctx(self));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "You can't deactivate your own account" });
    expect(deactivateUser).not.toHaveBeenCalled();
  });
});
