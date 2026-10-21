import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  listFormSchemas: vi.fn(),
}));

vi.mock('@/lib/forms/permissionsService', () => ({
  listAccessibleFormIds: vi.fn(),
}));

import { GET } from '@/pages/api/forms/index';
import { listFormSchemas } from '@/lib/forms/formService';
import { listAccessibleFormIds } from '@/lib/forms/permissionsService';

function ctx(user: any) {
  return { locals: { user } } as any;
}

describe('GET /api/forms', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns every schema for a developer, without consulting form_permissions', async () => {
    vi.mocked(listFormSchemas).mockResolvedValue([{ id: '1' }, { id: '2' }] as any);
    const response = await GET(ctx({ id: 'dev-1', email: 'a@b.com', role: 'developer' }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.schemas).toHaveLength(2);
    expect(listAccessibleFormIds).not.toHaveBeenCalled();
  });

  it('returns only forms the client has been granted access to', async () => {
    vi.mocked(listFormSchemas).mockResolvedValue([{ id: '1' }, { id: '2' }] as any);
    vi.mocked(listAccessibleFormIds).mockResolvedValue(['2']);

    const response = await GET(ctx({ id: 'client-1', email: 'a@b.com', role: 'client' }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.schemas).toEqual([{ id: '2' }]);
  });

  it('never sends a client a module row, even one it was granted', async () => {
    vi.mocked(listFormSchemas).mockResolvedValue([
      { id: '1', kind: 'module' },
      { id: '2', kind: 'form' },
    ] as any);
    vi.mocked(listAccessibleFormIds).mockResolvedValue(['1', '2']);

    const response = await GET(ctx({ id: 'client-1', email: 'a@b.com', role: 'client' }));
    const body = await response.json();

    expect(body.schemas).toEqual([{ id: '2', kind: 'form' }]);
  });
});
