import { describe, it, expect } from 'vitest';
import { GET } from '@/pages/api/auth/me';

function ctx(user: any) {
  return { locals: { user } } as any;
}

describe('GET /api/auth/me', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it("returns the caller's own identity for any authenticated role", async () => {
    const user = { id: '1', email: 'client@example.com', role: 'client' };
    const response = await GET(ctx(user));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(user);
  });
});
