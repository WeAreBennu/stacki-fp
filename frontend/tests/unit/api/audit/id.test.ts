import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/audit/auditService', () => ({
  getAuditLog: vi.fn(),
}));

import { GET } from '@/pages/api/audit/[id]';
import { getAuditLog } from '@/lib/audit/auditService';

function ctx(user: any) {
  return {
    locals: { user },
    params: { id: '123e4567-e89b-12d3-a456-426614174000' },
  } as any;
}

describe('GET /api/audit/[id]', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }))).status).toBe(403);
  });

  it('returns the log for an admin', async () => {
    vi.mocked(getAuditLog).mockResolvedValue({ id: '1' } as any);
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(200);
  });
});
