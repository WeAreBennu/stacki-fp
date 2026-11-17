import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  getFormSchema: vi.fn(),
}));

import { GET } from '@/pages/api/forms/[id]';
import { getFormSchema } from '@/lib/forms/formService';

function ctx(user: any) {
  return { locals: { user }, params: { id: 'form_1' } } as any;
}

const client = { id: '1', email: 'a@b.com', role: 'client' };

describe('GET /api/forms/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns the schema for a developer', async () => {
    vi.mocked(getFormSchema).mockResolvedValue({ id: 'form_1' } as any);
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'developer' }));
    expect(response.status).toBe(200);
  });

  it('returns the build sheet flow to a client', async () => {
    vi.mocked(getFormSchema).mockResolvedValue({ id: 'form_1', kind: 'flow' } as any);
    const response = await GET(ctx(client));
    expect(response.status).toBe(200);
  });

  it.each(['module', 'form', undefined])('returns 404 to a client asking for a %s row', async (kind) => {
    vi.mocked(getFormSchema).mockResolvedValue({ id: 'form_1', kind } as any);

    const response = await GET(ctx(client));
    expect(response.status).toBe(404);
  });

  it('returns a module to an admin', async () => {
    vi.mocked(getFormSchema).mockResolvedValue({ id: 'form_1', kind: 'module' } as any);

    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(200);
  });
});
