import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({
  listSubmissions: vi.fn(),
}));
vi.mock('@/lib/submissions/draftSubmissions', () => ({
  listDraftSubmissions: vi.fn(),
}));
vi.mock('@/lib/submissions/annotatePendingEditRequests', () => ({
  annotatePendingEditRequests: vi.fn(async (rows) => rows),
}));

import { GET } from '@/pages/api/submissions/index';
import { listSubmissions } from '@/lib/submissions/submissionService';
import { listDraftSubmissions } from '@/lib/submissions/draftSubmissions';

function ctx(user: any, query = '') {
  return {
    locals: { user },
    url: new URL(`http://localhost/api/submissions${query}`),
  } as any;
}

describe('GET /api/submissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listDraftSubmissions).mockResolvedValue([]);
  });

  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }))).status).toBe(403);
  });

  it('returns submissions for an admin', async () => {
    vi.mocked(listSubmissions).mockResolvedValue({
      submissions: [],
      total: 0,
      page: 1,
      limit: 50,
      totalPages: 0,
    } as any);
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(200);
  });

  it('passes the company slug filter on (#199)', async () => {
    vi.mocked(listSubmissions).mockResolvedValue({ submissions: [], total: 0, page: 1, limit: 5, totalPages: 0 } as any);
    await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }, '?company=acme-inc&limit=5'));
    expect(listSubmissions).toHaveBeenCalledWith(expect.objectContaining({ company: 'acme-inc', limit: 5 }));
  });

  it('merges live drafts from form_drafts when status includes drafts or is unfiltered', async () => {
    vi.mocked(listDraftSubmissions).mockResolvedValue([
      { id: 'draft-1', status: 'draft', is_live_draft: true, created_at: '2026-10-05T10:00:00Z' } as any,
    ]);
    vi.mocked(listSubmissions).mockResolvedValue({
      submissions: [{ id: 'sub-1', status: 'submitted', created_at: '2026-10-04T10:00:00Z' }],
      total: 1,
      page: 1,
      limit: 50,
      totalPages: 1,
    } as any);

    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.total).toBe(2);
    expect(body.submissions.map((s: any) => s.id)).toEqual(['draft-1', 'sub-1']);
  });

  it('skips querying form_drafts when filtering for non-draft statuses only', async () => {
    vi.mocked(listSubmissions).mockResolvedValue({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 } as any);

    await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }, '?status=submitted'));

    expect(listDraftSubmissions).not.toHaveBeenCalled();
  });

  it('expands the submission query window when paginating past page 1 with drafts', async () => {
    vi.mocked(listDraftSubmissions).mockResolvedValue([
      { id: 'draft-1', status: 'draft', is_live_draft: true, created_at: '2026-10-05T10:00:00Z' } as any,
    ]);
    vi.mocked(listSubmissions).mockResolvedValue({
      submissions: [
        { id: 'sub-2', status: 'submitted', created_at: '2026-10-04T10:00:00Z' },
        { id: 'sub-1', status: 'submitted', created_at: '2026-10-03T10:00:00Z' },
      ],
      total: 2,
      page: 1,
      limit: 4,
      totalPages: 1,
    } as any);

    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }, '?page=2&limit=2'));
    const body = await response.json();

    expect(listSubmissions).toHaveBeenCalledWith(expect.objectContaining({ page: 1, limit: 4 }));
    expect(body.submissions.map((s: any) => s.id)).toEqual(['sub-1']);
    expect(body.page).toBe(2);
    expect(body.total).toBe(3);
  });
});
