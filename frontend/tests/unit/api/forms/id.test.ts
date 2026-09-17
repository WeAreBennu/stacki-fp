import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  getFormSchema: vi.fn(),
}));

import { GET } from '@/pages/api/forms/[id]';
import { getFormSchema } from '@/lib/forms/formService';

function ctx(user: any) {
  return { locals: { user }, params: { id: 'form_1' } } as any;
}

describe('GET /api/forms/[id]', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns the schema for any authenticated role, including client', async () => {
    vi.mocked(getFormSchema).mockResolvedValue({ id: 'form_1' } as any);
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }));
    expect(response.status).toBe(200);
  });
});
