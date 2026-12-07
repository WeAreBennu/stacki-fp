import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/flows/duplicate/duplicateFlowResponse', () => ({
  duplicateFlowResponse: vi.fn(async () => new Response('{}', { status: 201 })),
}));

import { POST } from '@/pages/api/submissions/mine/[reference]/duplicate';
import { duplicateFlowResponse } from '@/lib/flows/duplicate/duplicateFlowResponse';

const client = { id: 'user-1', email: 'a@b.com', role: 'client' };

function ctx(user: unknown, reference: string, body?: string) {
  const request = new Request('http://localhost/api', { method: 'POST', body });
  return { locals: { user }, params: { reference }, request } as any;
}

describe('POST /api/submissions/mine/[reference]/duplicate', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when unauthenticated', async () => {
    expect((await POST(ctx(null, 'BS-ABC12345'))).status).toBe(401);
  });

  it('returns 403 for staff: duplicating is for customers', async () => {
    expect((await POST(ctx({ ...client, role: 'admin' }, 'BS-ABC12345'))).status).toBe(403);
    expect(duplicateFlowResponse).not.toHaveBeenCalled();
  });

  it('returns 400 for an empty reference', async () => {
    expect((await POST(ctx(client, ''))).status).toBe(400);
  });

  it('treats an empty body as not replacing a draft', async () => {
    const response = await POST(ctx(client, 'BS-ABC12345'));

    expect(response.status).toBe(201);
    expect(duplicateFlowResponse).toHaveBeenCalledWith(client, { reference: 'BS-ABC12345', replaceDraft: false });
  });

  it('passes replaceDraft through', async () => {
    await POST(ctx(client, 'BS-ABC12345', JSON.stringify({ replaceDraft: true })));

    expect(duplicateFlowResponse).toHaveBeenCalledWith(client, { reference: 'BS-ABC12345', replaceDraft: true });
  });

  it('returns 400 for a malformed or unexpected body', async () => {
    expect((await POST(ctx(client, 'BS-ABC12345', '{not json'))).status).toBe(400);
    expect((await POST(ctx(client, 'BS-ABC12345', JSON.stringify({ status: 'draft' })))).status).toBe(400);
    expect(duplicateFlowResponse).not.toHaveBeenCalled();
  });
});
