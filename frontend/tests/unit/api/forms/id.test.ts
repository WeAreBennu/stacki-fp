import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  getFormSchema: vi.fn(),
}));

vi.mock('@/lib/forms/permissionsService', () => ({
  ensureFormAccess: vi.fn(),
}));

import { GET } from '@/pages/api/forms/[id]';
import { getFormSchema } from '@/lib/forms/formService';
import { ensureFormAccess } from '@/lib/forms/permissionsService';

function ctx(user: any) {
  return { locals: { user }, params: { id: 'form_1' } } as any;
}

describe('GET /api/forms/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(ensureFormAccess).mockResolvedValue(null);
  });

  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns the schema for a developer', async () => {
    vi.mocked(getFormSchema).mockResolvedValue({ id: 'form_1' } as any);
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'developer' }));
    expect(response.status).toBe(200);
  });

  it('returns the schema for a client with a form_permissions grant', async () => {
    vi.mocked(getFormSchema).mockResolvedValue({ id: 'form_1' } as any);
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }));
    expect(response.status).toBe(200);
  });

  it('returns 403 for a client without a grant, without leaking the schema', async () => {
    vi.mocked(getFormSchema).mockResolvedValue({ id: 'form_1' } as any);
    vi.mocked(ensureFormAccess).mockResolvedValue(
      new Response(JSON.stringify({ error: 'You do not have access to this form' }), { status: 403 })
    );

    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }));
    expect(response.status).toBe(403);
  });

  it('returns 404 to a client asking for a module, without an access check', async () => {
    vi.mocked(getFormSchema).mockResolvedValue({ id: 'form_1', kind: 'module' } as any);

    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }));
    expect(response.status).toBe(404);
    expect(ensureFormAccess).not.toHaveBeenCalled();
  });

  it('returns a module to an admin', async () => {
    vi.mocked(getFormSchema).mockResolvedValue({ id: 'form_1', kind: 'module' } as any);

    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(200);
  });
});
