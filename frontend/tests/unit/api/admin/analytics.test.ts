import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db/supabase', () => ({ createServerClient: vi.fn(() => ({ server: true })) }));
vi.mock('@/lib/analytics/loadAnalytics', () => ({ loadAnalytics: vi.fn() }));

import { GET } from '@/pages/api/admin/analytics';
import { loadAnalytics } from '@/lib/analytics/loadAnalytics';

function ctx(user: any, query = '') {
  return {
    locals: { user },
    url: new URL(`http://localhost/api/admin/analytics${query}`),
  } as any;
}

describe('GET /api/admin/analytics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns 403 for non-admin roles', async () => {
    expect((await GET(ctx({ id: '1', role: 'client' }))).status).toBe(403);
    expect((await GET(ctx({ id: '2', role: 'developer' }))).status).toBe(403);
  });

  it('returns 400 when range is invalid', async () => {
    const res = await GET(ctx({ id: '1', role: 'admin' }, '?range=1y'));
    expect(res.status).toBe(400);
    expect(loadAnalytics).not.toHaveBeenCalled();
  });

  it('returns analytics for an admin with default and explicit ranges', async () => {
    const payload = { range: '30d', summary: { submittedCount: 2 } } as any;
    vi.mocked(loadAnalytics).mockResolvedValue(payload);

    const res = await GET(ctx({ id: '1', role: 'admin' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(payload);
    expect(loadAnalytics).toHaveBeenCalledWith({ server: true }, '30d');

    await GET(ctx({ id: '1', role: 'admin' }, '?range=all'));
    expect(loadAnalytics).toHaveBeenLastCalledWith({ server: true }, 'all');
  });

  it('returns 500 when loading analytics fails', async () => {
    vi.mocked(loadAnalytics).mockRejectedValueOnce(new Error('db error'));
    const res = await GET(ctx({ id: '1', role: 'admin' }));
    expect(res.status).toBe(500);
  });
});
