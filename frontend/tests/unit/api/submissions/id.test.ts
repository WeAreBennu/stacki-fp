import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/submissions/submissionService', async importActual => ({
  ...(await importActual<typeof import('@/lib/submissions/submissionService')>()),
  getSubmission: vi.fn(),
  updateSubmission: vi.fn(),
}));

import { GET, PATCH } from '@/pages/api/submissions/[id]';
import {
  getSubmission,
  updateSubmission,
  SubmissionConflictError,
} from '@/lib/submissions/submissionService';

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

const validPatchBody = { status: 'approved', edit_reason: 'Reviewed', expected_version: 1 };

describe('PATCH /api/submissions/[id]', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await PATCH(ctx(null, validPatchBody))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect(
      (await PATCH(ctx({ id: '1', email: 'a@b.com', role: 'client' }, validPatchBody))).status
    ).toBe(403);
  });

  it('returns 400 when edit_reason or expected_version is missing', async () => {
    const response = await PATCH(
      ctx({ id: '1', email: 'a@b.com', role: 'developer' }, { status: 'approved' })
    );
    expect(response.status).toBe(400);
    expect(updateSubmission).not.toHaveBeenCalled();
  });

  it('updates the submission for a developer, passing editor/reason/version through', async () => {
    vi.mocked(updateSubmission).mockResolvedValue({ id: SUBMISSION_ID } as any);
    const response = await PATCH(
      ctx({ id: 'dev-1', email: 'a@b.com', role: 'developer' }, validPatchBody)
    );

    expect(response.status).toBe(200);
    expect(updateSubmission).toHaveBeenCalledWith(
      SUBMISSION_ID,
      { status: 'approved' },
      { editedBy: 'dev-1', editReason: 'Reviewed', expectedVersion: 1 }
    );
  });

  it('returns 409 with the current submission when there is a version conflict', async () => {
    const current = { id: SUBMISSION_ID, version: 2 };
    vi.mocked(updateSubmission).mockRejectedValue(new SubmissionConflictError(current as any));

    const response = await PATCH(
      ctx({ id: 'dev-1', email: 'a@b.com', role: 'developer' }, validPatchBody)
    );
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.current).toEqual(current);
  });

  it('returns 404 when the submission does not exist', async () => {
    vi.mocked(updateSubmission).mockRejectedValue(new Error('Submission not found'));

    const response = await PATCH(
      ctx({ id: 'dev-1', email: 'a@b.com', role: 'developer' }, validPatchBody)
    );

    expect(response.status).toBe(404);
  });
});
