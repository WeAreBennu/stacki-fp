import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/health/healthCheck', () => ({
  getOverallHealth: vi.fn(),
}));

import { GET } from '@/pages/api/health/detailed';
import { getOverallHealth } from '@/lib/health/healthCheck';

// The detailed report names missing env vars and carries raw database error
// messages, so only staff may read it. /api/health stays public.
function ctx(user: unknown) {
  return { locals: { user } } as any;
}

const healthy = { status: 'healthy', timestamp: 't', checks: {} } as any;

describe('GET /api/health/detailed', () => {
  beforeEach(() => {
    vi.mocked(getOverallHealth).mockReset();
  });

  it('returns 401 to a signed-out caller without running the checks', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
    expect(getOverallHealth).not.toHaveBeenCalled();
  });

  it('returns 403 to a client', async () => {
    expect((await GET(ctx({ id: '1', role: 'client' }))).status).toBe(403);
    expect(getOverallHealth).not.toHaveBeenCalled();
  });

  it('returns the report to staff', async () => {
    vi.mocked(getOverallHealth).mockResolvedValue(healthy);
    for (const role of ['admin', 'developer']) {
      const response = await GET(ctx({ id: '1', role }));
      expect(response.status).toBe(200);
      expect((await response.json()).status).toBe('healthy');
    }
  });

  it('returns 503 when a check is unhealthy', async () => {
    vi.mocked(getOverallHealth).mockResolvedValue({ ...healthy, status: 'unhealthy' });
    expect((await GET(ctx({ id: '1', role: 'admin' }))).status).toBe(503);
  });

  it('returns 503 when the checks throw', async () => {
    vi.mocked(getOverallHealth).mockImplementation(async () => {
      throw new Error('boom');
    });
    expect((await GET(ctx({ id: '1', role: 'admin' }))).status).toBe(503);
  });
});
