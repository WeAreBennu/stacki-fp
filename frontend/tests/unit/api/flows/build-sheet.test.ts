import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('@/lib/flows/flowResponses', () => ({
  loadFlowResponse: vi.fn(),
}));

import { GET } from '@/pages/api/flows/build-sheet';
import { loadFlowResponse } from '@/lib/flows/flowResponses';

function ctx(user: any) {
  return { locals: { user } } as any;
}

describe('GET /api/flows/build-sheet', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    const response = await GET(ctx(null));

    expect(response.status).toBe(401);
    expect(loadFlowResponse).not.toHaveBeenCalled();
  });

  it('delegates to loadFlowResponse for the signed-in user', async () => {
    const user = { id: 'u1', role: 'client' };
    const delegated = new Response('{}', { status: 200 });
    vi.mocked(loadFlowResponse).mockResolvedValue(delegated);

    const response = await GET(ctx(user));

    expect(loadFlowResponse).toHaveBeenCalledWith(user);
    expect(response).toBe(delegated);
  });
});
