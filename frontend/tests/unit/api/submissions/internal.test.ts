import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/db/supabase', () => ({ createServerClient: vi.fn(() => ({})) }));
vi.mock('@/lib/flows/flowService', () => ({ loadPinnedModules: vi.fn() }));
vi.mock('@/lib/submissions/submissionService', () => ({ getSubmission: vi.fn() }));
vi.mock('@/lib/submissions/internalDataResponse', () => ({
  saveInternalResponse: vi.fn(async () => new Response('{}', { status: 200 })),
}));

import { PUT } from '@/pages/api/submissions/[id]/internal';
import { getSubmission } from '@/lib/submissions/submissionService';
import { loadPinnedModules } from '@/lib/flows/flowService';
import { saveInternalResponse } from '@/lib/submissions/internalDataResponse';

const ID = '123e4567-e89b-12d3-a456-426614174000';
const ctx = (role: string, id = ID, body: unknown = { data: {} }) =>
  ({ locals: { user: { id: 'u1', email: 'a@b.c', role } }, params: { id }, request: { json: async () => body } }) as any;

beforeEach(() => vi.clearAllMocks());

describe('PUT /api/submissions/[id]/internal', () => {
  it('is for admin and developer users only', async () => {
    expect((await PUT(ctx('client'))).status).toBe(403);
  });

  it('refuses a bad id and a missing submission', async () => {
    expect((await PUT(ctx('admin', 'nope'))).status).toBe(400);
    vi.mocked(getSubmission).mockResolvedValue(null);
    expect((await PUT(ctx('admin'))).status).toBe(404);
  });

  it('refuses a submission that is not a build sheet', async () => {
    vi.mocked(getSubmission).mockResolvedValue({ id: ID, module_revisions: null } as any);
    expect((await PUT(ctx('developer'))).status).toBe(400);
  });

  it('saves through the pinned modules', async () => {
    const submission = { id: ID, module_revisions: { 'shared-start': 1 }, form_data: {} };
    vi.mocked(getSubmission).mockResolvedValue(submission as any);
    vi.mocked(loadPinnedModules).mockResolvedValue({} as any);
    expect((await PUT(ctx('admin'))).status).toBe(200);
    expect(saveInternalResponse).toHaveBeenCalledWith(expect.objectContaining({ submission, modules: {}, userId: 'u1' }));
  });

  it('hides unexpected errors', async () => {
    vi.mocked(getSubmission).mockRejectedValue(new Error('db down'));
    expect((await PUT(ctx('admin'))).status).toBe(500);
  });
});
