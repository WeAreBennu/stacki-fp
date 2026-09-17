import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({
  getSubmission: vi.fn(),
  updateSubmission: vi.fn(),
}));

import { GET, PATCH } from '@/pages/api/submissions/[id]';
import { getSubmission, updateSubmission } from '@/lib/submissions/submissionService';

const SUBMISSION_ID = '123e4567-e89b-12d3-a456-426614174000';

function ctx(user: any, body?: any) {
  return {
    locals: { user },
    params: { id: SUBMISSION_ID },
    request: { json: async () => body },
  } as any;
}

describe('GET /api/submissions/[id]', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }))).status).toBe(403);
  });

  it('returns the submission for an admin', async () => {
    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID } as any);
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(200);
  });
});

describe('PATCH /api/submissions/[id]', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await PATCH(ctx(null, { status: 'processing' }))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect(
      (await PATCH(ctx({ id: '1', email: 'a@b.com', role: 'client' }, { status: 'processing' }))).status
    ).toBe(403);
  });

  it('updates the submission for a developer', async () => {
    vi.mocked(updateSubmission).mockResolvedValue({ id: SUBMISSION_ID } as any);
    const response = await PATCH(
      ctx({ id: '1', email: 'a@b.com', role: 'developer' }, { status: 'processing' })
    );
    expect(response.status).toBe(200);
  });
});
