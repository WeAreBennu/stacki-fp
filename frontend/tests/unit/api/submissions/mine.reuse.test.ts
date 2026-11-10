import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({ getMySubmissionByReference: vi.fn() }));
vi.mock('@/lib/forms/formService', () => ({ saveDraft: vi.fn(), getFormSchema: vi.fn() }));

import { POST } from '@/pages/api/submissions/mine/[reference]/reuse';
import { getMySubmissionByReference } from '@/lib/submissions/submissionService';
import { saveDraft, getFormSchema } from '@/lib/forms/formService';

function ctx(user: any, reference: string) {
  return { locals: { user }, params: { reference } } as any;
}

const SUBMISSION = {
  id: 'sub-1',
  user_id: 'user-1',
  reference: 'BS-ABC12345',
  status: 'approved',
  form_id: null,
  form_schema_id: 'schema-1',
  form_data: { step1: { field: 'value' } },
  version: 3,
  review_notes: undefined,
  reviewed_by: undefined,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('POST /api/submissions/mine/[reference]/reuse', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await POST(ctx(null, 'BS-ABC12345'))).status).toBe(401);
  });

  it('returns 404 when the reference is not the signed-in user\'s own', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue(null);
    const response = await POST(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, 'BS-OTHER0001'));
    expect(response.status).toBe(404);
  });

  it('creates a draft pre-filled with only form_data, no status/version/review fields', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue(SUBMISSION as any);
    vi.mocked(saveDraft).mockResolvedValue({ id: 'draft-1', form_id: 'schema-1', user_id: 'user-1' } as any);
    vi.mocked(getFormSchema).mockResolvedValue({ slug: 'back-grinding' } as any);

    const response = await POST(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, 'BS-ABC12345'));

    expect(response.status).toBe(201);
    expect(saveDraft).toHaveBeenCalledWith({
      form_id: 'schema-1',
      user_id: 'user-1',
      current_step: 0,
      completed_steps: [],
      data: { step1: { field: 'value' } },
    });
    const call = vi.mocked(saveDraft).mock.calls[0][0] as any;
    expect(call).not.toHaveProperty('status');
    expect(call).not.toHaveProperty('version');
    expect(call).not.toHaveProperty('review_notes');
    expect(call).not.toHaveProperty('reviewed_by');

    const body = await response.json();
    expect(body.formSlug).toBe('back-grinding');
  });

  it('returns 422 when the submission has no form to reuse', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue({ ...SUBMISSION, form_schema_id: null, form_id: null } as any);
    const response = await POST(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, 'BS-ABC12345'));
    expect(response.status).toBe(422);
  });
});
