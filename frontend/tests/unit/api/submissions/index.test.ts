import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({
  listSubmissions: vi.fn(),
}));

import { GET } from '@/pages/api/submissions/index';
import { listSubmissions } from '@/lib/submissions/submissionService';

function ctx(user: any) {
  return {
    locals: { user },
    url: new URL('http://localhost/api/submissions'),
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
});

describe('GET /api/submissions and ITAR controlled rows', () => {
  it('only includes them for verified US persons, with confidential values redacted', async () => {
    vi.mocked(listSubmissions).mockResolvedValue({
      submissions: [{ id: 's', form_data: { die: { t: 'enc:v1:aXY=:Y3Q=', n: 'x' } } }],
      total: 1, page: 1, limit: 50, totalPages: 1,
    } as any);

    const body = await (await GET(ctx({ id: '1', role: 'admin', usPerson: true }))).json();

    expect(vi.mocked(listSubmissions).mock.calls.at(-1)?.[0]).toMatchObject({ include_controlled: true });
    expect(body.submissions[0].form_data.die).toEqual({ t: '[Confidential]', n: 'x' });

    await GET(ctx({ id: '1', role: 'admin', usPerson: false }));
    expect(vi.mocked(listSubmissions).mock.calls.at(-1)?.[0]).toMatchObject({ include_controlled: false });
  });
});
