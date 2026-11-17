import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({
  getMySubmissionByReference: vi.fn(),
}));

import { GET } from '@/pages/api/submissions/mine/[reference]';
import { getMySubmissionByReference } from '@/lib/submissions/submissionService';

function ctx(user: any, reference: string) {
  return { locals: { user }, params: { reference } } as any;
}

describe('GET /api/submissions/mine/[reference]', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null, 'BS-ABC12345'))).status).toBe(401);
  });

  it('returns 404 when the reference does not belong to the signed-in user', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue(null);
    const response = await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, 'BS-OTHER0001'));
    expect(response.status).toBe(404);
    expect(getMySubmissionByReference).toHaveBeenCalledWith('BS-OTHER0001', 'user-1');
  });

  it('returns the redacted submission for its owner', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue({
      id: 'sub-1',
      user_id: 'user-1',
      reference: 'BS-ABC12345',
      status: 'submitted',
      form_data: { a: 1 },
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    } as any);

    const response = await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, 'BS-ABC12345'));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).not.toHaveProperty('review_notes');
    expect(body).not.toHaveProperty('reviewed_by');
  });
});
