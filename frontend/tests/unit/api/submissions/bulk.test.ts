import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({
  bulkUpdateSubmissions: vi.fn(),
}));

import { POST } from '@/pages/api/submissions/bulk';
import { bulkUpdateSubmissions } from '@/lib/submissions/submissionService';

function ctx(user: any, body: any) {
  return {
    locals: { user },
    request: { json: async () => body },
  } as any;
}

const body = { ids: ['123e4567-e89b-12d3-a456-426614174000'], status: 'under_review' };

describe('POST /api/submissions/bulk', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await POST(ctx(null, body))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await POST(ctx({ id: '1', email: 'a@b.com', role: 'client' }, body))).status).toBe(403);
  });

  it('bulk-updates for an admin', async () => {
    vi.mocked(bulkUpdateSubmissions).mockResolvedValue(undefined);
    const response = await POST(ctx({ id: '1', email: 'a@b.com', role: 'admin' }, body));
    expect(response.status).toBe(200);
  });
});
