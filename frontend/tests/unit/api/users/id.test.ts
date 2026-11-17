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

  it('updates the user for an admin', async () => {
    vi.mocked(updateUser).mockResolvedValue({ id: USER_ID } as any);
    const response = await PATCH(
      ctx({ id: '1', email: 'a@b.com', role: 'admin' }, { role: 'admin' })
    );
    expect(response.status).toBe(200);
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

describe('DELETE /api/users/[id] on your own account', () => {
  it('refuses with 400 and does not delete', async () => {
    vi.mocked(deleteUser).mockClear();
    const response = await DELETE(ctx({ id: USER_ID, email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "You can't delete your own account" });
    expect(deleteUser).not.toHaveBeenCalled();
  });
});
