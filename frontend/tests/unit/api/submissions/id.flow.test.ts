import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({
  getSubmission: vi.fn(),
}));
vi.mock('@/lib/flows/submissionFlowResponse', () => ({
  loadSubmissionFlowResponse: vi.fn(),
}));

import { GET } from '@/pages/api/submissions/[id]/flow';
import { getSubmission } from '@/lib/submissions/submissionService';
import { loadSubmissionFlowResponse } from '@/lib/flows/submissionFlowResponse';

const SUBMISSION_ID = '123e4567-e89b-12d3-a456-426614174000';

const ctx = (user: any, id = SUBMISSION_ID) => ({ locals: { user }, params: { id } }) as any;

describe('GET /api/submissions/[id]/flow', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await GET(ctx({ id: '1', role: 'client' }))).status).toBe(403);
  });

  it('returns 400 for an invalid id', async () => {
    expect((await GET(ctx({ id: '1', role: 'admin' }, 'not-a-uuid'))).status).toBe(400);
  });

  it('returns 404 when the submission does not exist', async () => {
    vi.mocked(getSubmission).mockResolvedValue(null);
    expect((await GET(ctx({ id: '1', role: 'admin' }))).status).toBe(404);
  });

  it('delegates to loadSubmissionFlowResponse for staff', async () => {
    const submission = { id: SUBMISSION_ID, module_revisions: { header: 1 } } as any;
    const expected = new Response(JSON.stringify({ ok: true }), { status: 200 });
    vi.mocked(getSubmission).mockResolvedValue(submission);
    vi.mocked(loadSubmissionFlowResponse).mockResolvedValue(expected);

    const response = await GET(ctx({ id: '1', role: 'developer' }));
    expect(response).toBe(expected);
    expect(loadSubmissionFlowResponse).toHaveBeenCalledWith(submission);
  });
});
