import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  listFormSchemas: vi.fn(),
}));

import { GET } from '@/pages/api/forms/index';
import { listFormSchemas } from '@/lib/forms/formService';

function ctx(user: any) {
  return { locals: { user } } as any;
}

const rows = [
  { id: '1', kind: 'module' },
  { id: '2', kind: 'form' },
  { id: '3', kind: 'flow' },
];

describe('GET /api/forms', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listFormSchemas).mockResolvedValue(rows as any);
  });

  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns every schema to a developer', async () => {
    const response = await GET(ctx({ id: 'dev-1', email: 'a@b.com', role: 'developer' }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.schemas).toEqual(rows);
  });

  it('returns only the build sheet flow to a client', async () => {
    const response = await GET(ctx({ id: 'client-1', email: 'a@b.com', role: 'client' }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.schemas).toEqual([{ id: '3', kind: 'flow' }]);
  });
});
