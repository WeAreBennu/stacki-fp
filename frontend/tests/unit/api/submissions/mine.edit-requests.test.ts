import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({
  getMySubmissionByReference: vi.fn(),
}));
vi.mock('@/lib/editRequests/editRequestService', async () => {
  const actual = await vi.importActual<typeof import('@/lib/editRequests/editRequestService')>(
    '@/lib/editRequests/editRequestService'
  );
  return { ...actual, createEditRequest: vi.fn(), listEditRequestsForSubmission: vi.fn() };
});

import { GET, POST } from '@/pages/api/submissions/mine/[reference]/edit-requests';
import { getMySubmissionByReference } from '@/lib/submissions/submissionService';
import {
  createEditRequest,
  listEditRequestsForSubmission,
  EditRequestNotAllowedError,
} from '@/lib/editRequests/editRequestService';

const USER = { id: 'u1', email: 'a@b.com', role: 'client' };

function ctx(body?: unknown) {
  return {
    locals: { user: USER },
    params: { reference: 'BS-ABC12345' },
    request: { json: async () => body },
  } as any;
}

describe('GET /api/submissions/mine/[reference]/edit-requests', () => {
  it('returns 401 when unauthenticated', async () => {
    const response = await GET({ locals: { user: null }, params: { reference: 'BS-1' } } as any);
    expect(response.status).toBe(401);
  });

  it('returns 404 when the submission is not the signed-in user\'s', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue(null);
    expect((await GET(ctx())).status).toBe(404);
  });

  it('returns only the signed-in user\'s own requests', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue({ id: 's1' } as any);
    vi.mocked(listEditRequestsForSubmission).mockResolvedValue([
      { id: 'r1', requested_by: 'u1' },
      { id: 'r2', requested_by: 'someone-else' },
    ] as any);

    const response = await GET(ctx());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([{ id: 'r1', requested_by: 'u1' }]);
  });
});

describe('POST /api/submissions/mine/[reference]/edit-requests', () => {
  it('returns 400 for an empty message', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue({ id: 's1' } as any);
    expect((await POST(ctx({ message: '' }))).status).toBe(400);
  });

  it('creates the request for the signed-in user', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue({ id: 's1' } as any);
    vi.mocked(createEditRequest).mockResolvedValue({ id: 'r1', status: 'pending' } as any);

    const response = await POST(ctx({ message: 'Fix the width' }));

    expect(response.status).toBe(201);
    expect(createEditRequest).toHaveBeenCalledWith({ submissionId: 's1', requestedBy: 'u1', message: 'Fix the width' });
  });

  it('returns 409 once the submission is no longer submitted', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue({ id: 's1' } as any);
    vi.mocked(createEditRequest).mockRejectedValue(new EditRequestNotAllowedError());

    const response = await POST(ctx({ message: 'Too late' }));

    expect(response.status).toBe(409);
  });
});
