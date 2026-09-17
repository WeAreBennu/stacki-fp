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

  it('deactivates the user for an admin', async () => {
    vi.mocked(deactivateUser).mockResolvedValue({ id: '1', is_active: false } as any);
    const response = await POST(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(200);
  });
});
