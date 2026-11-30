import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/editRequests/editRequestService', async () => {
  const actual = await vi.importActual<typeof import('@/lib/editRequests/editRequestService')>(
    '@/lib/editRequests/editRequestService'
  );
  return { ...actual, resolveEditRequest: vi.fn() };
});

import { PATCH } from '@/pages/api/submissions/[id]/edit-requests/[requestId]';
import { resolveEditRequest, EditRequestNotPendingError } from '@/lib/editRequests/editRequestService';

const REQUEST_ID = '123e4567-e89b-12d3-a456-426614174000';

function ctx(user: any, body: unknown) {
  return {
    locals: { user },
    params: { id: 's1', requestId: REQUEST_ID },
    request: { json: async () => body },
  } as any;
}

describe('PATCH /api/submissions/[id]/edit-requests/[requestId]', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await PATCH(ctx(null, { status: 'approved' }))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await PATCH(ctx({ id: '1', role: 'client' }, { status: 'approved' }))).status).toBe(403);
  });

  it('returns 400 for an invalid status', async () => {
    const response = await PATCH(ctx({ id: '1', role: 'admin' }, { status: 'maybe' }));
    expect(response.status).toBe(400);
  });

  it('resolves the request for an admin', async () => {
    vi.mocked(resolveEditRequest).mockResolvedValue({ id: REQUEST_ID, status: 'approved' } as any);

    const response = await PATCH(ctx({ id: 'admin-1', role: 'admin' }, { status: 'approved', resolution_note: 'ok' }));

    expect(response.status).toBe(200);
    expect(resolveEditRequest).toHaveBeenCalledWith(REQUEST_ID, {
      status: 'approved',
      resolvedBy: 'admin-1',
      resolutionNote: 'ok',
    });
  });

  it('returns 409 when the request was already resolved', async () => {
    vi.mocked(resolveEditRequest).mockRejectedValue(new EditRequestNotPendingError());

    const response = await PATCH(ctx({ id: 'admin-1', role: 'admin' }, { status: 'declined' }));

    expect(response.status).toBe(409);
  });
});
