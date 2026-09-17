import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/audit/auditService', () => ({
  listAuditLogs: vi.fn(),
}));

import { GET } from '@/pages/api/audit/index';
import { listAuditLogs } from '@/lib/audit/auditService';

function ctx(user: any) {
  return {
    locals: { user },
    url: new URL('http://localhost/api/audit'),
  } as any;
}

describe('GET /api/audit', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }))).status).toBe(403);
  });

  it('returns audit logs for an admin', async () => {
    vi.mocked(listAuditLogs).mockResolvedValue({ logs: [], total: 0, page: 1, limit: 50, totalPages: 0 } as any);
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(200);
  });
});
