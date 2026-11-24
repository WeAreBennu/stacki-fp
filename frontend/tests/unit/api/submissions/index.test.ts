import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({
  listSubmissions: vi.fn(),
}));

import { GET } from '@/pages/api/submissions/index';
import { listSubmissions } from '@/lib/submissions/submissionService';

function ctx(user: any, query = '') {
  return {
    locals: { user },
    url: new URL(`http://localhost/api/submissions${query}`),
  } as any;
}

describe('GET /api/submissions', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }))).status).toBe(403);
  });

  it('returns submissions for an admin', async () => {
    vi.mocked(listSubmissions).mockResolvedValue({
      submissions: [],
      total: 0,
      page: 1,
      limit: 50,
      totalPages: 0,
    } as any);
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(200);
  });

  it('passes the company slug filter on (#199)', async () => {
    vi.mocked(listSubmissions).mockResolvedValue({ submissions: [], total: 0, page: 1, limit: 5, totalPages: 0 } as any);
    await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }, '?company=acme-inc&limit=5'));
    expect(listSubmissions).toHaveBeenCalledWith(expect.objectContaining({ company: 'acme-inc', limit: 5 }));
  });
});
