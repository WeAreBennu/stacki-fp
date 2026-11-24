import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/users/userService', () => ({
  getUser: vi.fn(),
  updateUser: vi.fn(),
  deleteUser: vi.fn(),
}));

import { GET, PATCH, DELETE } from '@/pages/api/users/[id]';
import { getUser, updateUser, deleteUser } from '@/lib/users/userService';

const USER_ID = '123e4567-e89b-12d3-a456-426614174000';

function ctx(user: any, body?: any) {
  return {
    locals: { user },
    params: { id: USER_ID },
    request: { json: async () => body },
  } as any;
}

describe('GET /api/users/[id]', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }))).status).toBe(403);
  });

  it('returns the user for an admin', async () => {
    vi.mocked(getUser).mockResolvedValue({ id: USER_ID } as any);
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(200);
  });
});

describe('PATCH /api/users/[id]', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await PATCH(ctx(null, { role: 'admin' }))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await PATCH(ctx({ id: '1', email: 'a@b.com', role: 'client' }, { role: 'admin' }))).status).toBe(403);
  });

  it('updates the user for an admin, as that admin', async () => {
    vi.mocked(updateUser).mockResolvedValue({ ok: true, user: { id: USER_ID } } as any);
    const response = await PATCH(
      ctx({ id: '1', email: 'a@b.com', role: 'admin' }, { role: 'admin', first_name: ' Ada ' })
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: USER_ID });
    expect(updateUser).toHaveBeenCalledWith(USER_ID, { role: 'admin', first_name: 'Ada' }, '1');
  });

  it('returns 404 when the user does not exist', async () => {
    vi.mocked(updateUser).mockResolvedValue({ ok: false, reason: 'not_found' });
    const response = await PATCH(ctx({ id: '1', email: 'a@b.com', role: 'admin' }, { first_name: 'Ada' }));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'User not found' });
  });

  it('returns 409 naming the email field when another account uses the email', async () => {
    vi.mocked(updateUser).mockResolvedValue({ ok: false, reason: 'email_taken' });
    const response = await PATCH(ctx({ id: '1', email: 'a@b.com', role: 'admin' }, { email: 'taken@example.com' }));
    expect(response.status).toBe(409);
    const message = 'Another account already uses that email';
    expect(await response.json()).toEqual({ error: message, details: [{ path: ['email'], message }] });
  });

  it('returns 400 with the rule that failed for an invalid field', async () => {
    const response = await PATCH(ctx({ id: '1', email: 'a@b.com', role: 'admin' }, { last_name: 'x'.repeat(101) }));
    expect(response.status).toBe(400);
    expect((await response.json()).details[0].message).toBe('Last name must be 100 characters or fewer');
  });

  it('returns 403 for a developer: only admins manage users', async () => {
    vi.mocked(updateUser).mockClear();
    const response = await PATCH(ctx({ id: '1', email: 'a@b.com', role: 'developer' }, { role: 'admin' }));
    expect(response.status).toBe(403);
    expect(updateUser).not.toHaveBeenCalled();
  });
});

describe('DELETE /api/users/[id]', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await DELETE(ctx(null))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await DELETE(ctx({ id: '1', email: 'a@b.com', role: 'client' }))).status).toBe(403);
  });

  it('returns 403 for a developer', async () => {
    expect((await DELETE(ctx({ id: '1', email: 'a@b.com', role: 'developer' }))).status).toBe(403);
  });

  it('deletes the user for an admin', async () => {
    vi.mocked(deleteUser).mockResolvedValue(undefined);
    const response = await DELETE(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(204);
  });
});

describe('PATCH /api/users/[id] on your own account', () => {
  const self = { id: USER_ID, email: 'a@b.com', role: 'admin' };

  it.each([
    [{ role: 'client' }, "You can't change your own role"],
    [{ is_active: false }, "You can't deactivate or reactivate your own account"],
    [{ first_name: 'Ada', role: 'client' }, "You can't change your own role"],
  ])('refuses %o with 403 and changes nothing', async (body, error) => {
    vi.mocked(updateUser).mockClear();
    const response = await PATCH(ctx(self, body));
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('still lets an admin edit their own details', async () => {
    vi.mocked(updateUser).mockResolvedValue({ ok: true, user: { id: USER_ID } } as any);
    const response = await PATCH(ctx(self, { first_name: 'Ada', email: 'new@b.com' }));
    expect(response.status).toBe(200);
    expect(updateUser).toHaveBeenCalledWith(USER_ID, { first_name: 'Ada', email: 'new@b.com' }, USER_ID);
  });
});

describe('DELETE /api/users/[id] on your own account', () => {
  it('refuses with 400 and does not delete', async () => {
    vi.mocked(deleteUser).mockClear();
    const response = await DELETE(ctx({ id: USER_ID, email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "You can't delete your own account" });
    expect(deleteUser).not.toHaveBeenCalled();
  });
});
