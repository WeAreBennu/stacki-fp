import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/editRequests/editRequestService', () => ({
  listEditRequestsForSubmission: vi.fn(),
}));

import { GET } from '@/pages/api/submissions/[id]/edit-requests/index';
import { listEditRequestsForSubmission } from '@/lib/editRequests/editRequestService';

const SUBMISSION_ID = '123e4567-e89b-12d3-a456-426614174000';

function ctx(user: any) {
  return { locals: { user }, params: { id: SUBMISSION_ID } } as any;
}

describe('GET /api/submissions/[id]/edit-requests', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }))).status).toBe(403);
  });

  it('returns 400 for an invalid id', async () => {
    const response = await GET({ locals: { user: { id: '1', role: 'admin' } }, params: { id: 'not-a-uuid' } } as any);
    expect(response.status).toBe(400);
  });

  it('returns the requests for an admin', async () => {
    const requests = [{ id: 'r1', submission_id: SUBMISSION_ID, status: 'pending' }];
    vi.mocked(listEditRequestsForSubmission).mockResolvedValue(requests as any);

    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(requests);
    expect(listEditRequestsForSubmission).toHaveBeenCalledWith(SUBMISSION_ID);
  });
});
