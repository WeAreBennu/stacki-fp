import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({ getMySubmissionByReference: vi.fn() }));
vi.mock('@/lib/pdf', () => ({
  CLIENT_AUDIENCE: { kind: 'client' },
  loadSubmissionSections: vi.fn().mockResolvedValue([{ title: 'Back grinding', fields: [] }]),
}));

import { GET } from '@/pages/api/submissions/mine/[reference]/sections';
import { getMySubmissionByReference } from '@/lib/submissions/submissionService';
import { loadSubmissionSections } from '@/lib/pdf';

function ctx(user: any, reference: string) {
  return { locals: { user }, params: { reference } } as any;
}

const SUBMISSION = {
  id: 'sub-1',
  user_id: 'user-1',
  reference: 'BS-ABC12345',
  status: 'submitted',
  form_data: {},
  document_number: 'FM-1234',
  document_revision: 'B',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('GET /api/submissions/mine/[reference]/sections', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null, 'BS-ABC12345'))).status).toBe(401);
  });

  it('returns 400 for an invalid reference', async () => {
    const response = await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, ''));
    expect(response.status).toBe(400);
  });

  it('returns 404 when the reference is not the signed-in user\'s own', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue(null);
    const response = await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, 'BS-OTHER0001'));
    expect(response.status).toBe(404);
  });

  it('returns the document info and sections for the owner', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue(SUBMISSION as any);
    const response = await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, 'BS-ABC12345'));
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body).toEqual({
      documentNumber: 'FM-1234',
      documentRevision: 'B',
      submittedAt: '2026-01-01T00:00:00Z',
      sections: [{ title: 'Back grinding', fields: [] }],
    });
    expect(loadSubmissionSections).toHaveBeenCalledWith(SUBMISSION, { kind: 'client' });
  });
});
