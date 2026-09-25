import { describe, it, expect, vi, beforeEach } from 'vitest';

const { setUsPersonVerified } = vi.hoisted(() => ({ setUsPersonVerified: vi.fn() }));
vi.mock('@/lib/users/setUsPersonVerified', () => ({ setUsPersonVerified }));

import { POST } from '@/pages/api/users/[id]/us-person';

const TARGET = '123e4567-e89b-12d3-a456-426614174000';
const admin = { id: 'admin-1', email: 'a@b.com', role: 'admin', usPerson: true };

const ctx = (user: unknown, body: unknown, id = TARGET) =>
  ({
    locals: { user },
    params: { id },
    request: new Request('http://localhost/api/users/x/us-person', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  }) as any;

describe('POST /api/users/[id]/us-person', () => {
  beforeEach(() => vi.clearAllMocks());

  it('is for admins only', async () => {
    expect((await POST(ctx(null, { verified: true }))).status).toBe(401);
    expect((await POST(ctx({ ...admin, role: 'developer' }, { verified: true }))).status).toBe(403);
    expect(setUsPersonVerified).not.toHaveBeenCalled();
  });

  it('never lets an admin verify themselves', async () => {
    const response = await POST(ctx(admin, { verified: true }, 'admin-1'.padEnd(36, '0')));
    expect(response.status).toBe(400);
    const self = { ...admin, id: TARGET };
    expect((await POST(ctx(self, { verified: true }))).status).toBe(403);
    expect(setUsPersonVerified).not.toHaveBeenCalled();
  });

  it('rejects a bad body', async () => {
    expect((await POST(ctx(admin, '{nope'))).status).toBe(400);
    expect((await POST(ctx(admin, { verified: 'yes' }))).status).toBe(400);
    expect((await POST(ctx(admin, { verified: true, role: 'admin' }))).status).toBe(400);
  });

  it('sets the flag as the calling admin', async () => {
    setUsPersonVerified.mockResolvedValue({ id: TARGET, us_person_verified: true });
    const response = await POST(ctx(admin, { verified: true }));
    expect(response.status).toBe(200);
    expect(setUsPersonVerified).toHaveBeenCalledWith(TARGET, true, 'admin-1');
  });

  it('returns 404 for an unknown user and 500 without detail otherwise', async () => {
    setUsPersonVerified.mockRejectedValueOnce(new Error('User not found'));
    expect((await POST(ctx(admin, { verified: false }))).status).toBe(404);
    setUsPersonVerified.mockRejectedValueOnce(new Error('db: secret'));
    const response = await POST(ctx(admin, { verified: false }));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('secret');
  });
});
