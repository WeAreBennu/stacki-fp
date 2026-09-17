import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  listFormSchemas: vi.fn(),
}));

import { GET } from '@/pages/api/forms/index';
import { listFormSchemas } from '@/lib/forms/formService';

function ctx(user: any) {
  return { locals: { user } } as any;
}

describe('GET /api/forms', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns schemas for any authenticated role, including client', async () => {
    vi.mocked(listFormSchemas).mockResolvedValue([{ id: '1' }] as any);
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }));
    expect(response.status).toBe(200);
  });
});
