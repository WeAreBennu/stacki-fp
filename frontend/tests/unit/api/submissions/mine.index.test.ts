import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({
  listMySubmissions: vi.fn(),
}));
vi.mock('@/lib/submissions/draftSubmissions', () => ({
  listMyDraftSubmissions: vi.fn(),
}));

import { GET } from '@/pages/api/submissions/mine/index';
import { listMySubmissions } from '@/lib/submissions/submissionService';
import { listMyDraftSubmissions } from '@/lib/submissions/draftSubmissions';

function ctx(user: any, search = '') {
  return {
    locals: { user },
    url: new URL(`http://localhost/api/submissions/mine${search}`),
  } as any;
}

describe('GET /api/submissions/mine', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listMyDraftSubmissions).mockResolvedValue([]);
  });

  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('allows any signed-in role, not just admin/developer', async () => {
    vi.mocked(listMySubmissions).mockResolvedValue({
      submissions: [], total: 0, page: 1, limit: 50, totalPages: 0,
    } as any);
    const response = await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }));
    expect(response.status).toBe(200);
  });

  it('always scopes to the signed-in user id, ignoring a client-supplied user_id', async () => {
    vi.mocked(listMySubmissions).mockResolvedValue({
      submissions: [], total: 0, page: 1, limit: 50, totalPages: 0,
    } as any);

    await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, '?user_id=someone-elses-id'));

    expect(listMySubmissions).toHaveBeenCalledWith('user-1', expect.not.objectContaining({ user_id: expect.anything() }));
  });

  it('parses search, status, date and pagination params', async () => {
    vi.mocked(listMySubmissions).mockResolvedValue({
      submissions: [], total: 0, page: 2, limit: 10, totalPages: 0,
    } as any);

    await GET(ctx(
      { id: 'user-1', email: 'a@b.com', role: 'client' },
      '?search=widget&status=submitted,approved&page=2&limit=10&date_from=2026-01-01T00:00:00.000Z&date_to=2026-12-31T00:00:00.000Z'
    ));

    expect(listMySubmissions).toHaveBeenCalledWith('user-1', expect.objectContaining({
      search: 'widget',
      status: ['submitted', 'approved'],
      page: 2,
      limit: 10,
    }));
  });

  it('returns 400 on invalid filters', async () => {
    const response = await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, '?status=not-a-status'));
    expect(response.status).toBe(400);
  });

  it('returns 500 when the service throws', async () => {
    vi.mocked(listMySubmissions).mockRejectedValue(new Error('db down'));
    const response = await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }));
    expect(response.status).toBe(500);
  });

  it('includes the user live drafts when status is unfiltered or includes draft', async () => {
    vi.mocked(listMyDraftSubmissions).mockResolvedValue([
      { id: 'draft-1', status: 'draft', is_live_draft: true, resume_href: '/forms/build-sheet', created_at: '2026-10-05T10:00:00Z' } as any,
    ]);
    vi.mocked(listMySubmissions).mockResolvedValue({
      submissions: [{ id: 'sub-1', status: 'submitted', created_at: '2026-10-01T10:00:00Z' }],
      total: 1,
      page: 1,
      limit: 50,
      totalPages: 1,
    } as any);

    const response = await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.total).toBe(2);
    expect(body.submissions.map((s: any) => s.id)).toEqual(['draft-1', 'sub-1']);
  });

  it('skips querying form_drafts when status filters exclude draft', async () => {
    vi.mocked(listMySubmissions).mockResolvedValue({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 } as any);

    await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, '?status=approved'));

    expect(listMyDraftSubmissions).not.toHaveBeenCalled();
  });

  it('expands the submission query window when paginating past page 1 with drafts', async () => {
    vi.mocked(listMyDraftSubmissions).mockResolvedValue([
      { id: 'draft-1', status: 'draft', is_live_draft: true, created_at: '2026-10-05T10:00:00Z' } as any,
    ]);
    vi.mocked(listMySubmissions).mockResolvedValue({
      submissions: [
        { id: 'sub-2', status: 'submitted', created_at: '2026-10-04T10:00:00Z' },
        { id: 'sub-1', status: 'submitted', created_at: '2026-10-03T10:00:00Z' },
      ],
      total: 2,
      page: 1,
      limit: 4,
      totalPages: 1,
    } as any);

    const response = await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, '?page=2&limit=2'));
    const body = await response.json();

    expect(listMySubmissions).toHaveBeenCalledWith('user-1', expect.objectContaining({ page: 1, limit: 4 }));
    expect(body.submissions.map((s: any) => s.id)).toEqual(['sub-1']);
    expect(body.total).toBe(3);
  });
});
