import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockFrom = vi.fn();
const mockSupabase = { from: mockFrom };

vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => mockSupabase }));

const {
  listDraftSubmissions,
  listMyDraftSubmissions,
  getDraftSubmission,
} = await import('@/lib/submissions/draftSubmissions');

const USER_1 = '123e4567-e89b-12d3-a456-426614174001';
const FORM_1 = '123e4567-e89b-12d3-a456-426614174010';
const DRAFT_1 = '123e4567-e89b-12d3-a456-426614174099';

const rawDraft = {
  id: DRAFT_1,
  form_id: FORM_1,
  user_id: USER_1,
  data: { start: { main: { part_number: 'QP-900' } } },
  module_revisions: { 'shared-start': 1 },
  flow_version: 2,
  created_at: '2026-10-01T08:00:00Z',
  updated_at: '2026-10-02T09:00:00Z',
  last_saved_at: '2026-10-02T09:30:00Z',
};

function queryChain(result: { data: any; error: any }) {
  const chain: any = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    order: vi.fn().mockResolvedValue(result),
    single: vi.fn().mockResolvedValue(result),
    maybeSingle: vi.fn().mockResolvedValue(result),
  };
  return chain;
}

describe('listDraftSubmissions', () => {
  beforeEach(() => vi.clearAllMocks());

  it('maps form_drafts rows to SubmissionWithUser with live draft metadata', async () => {
    const draftsChain = queryChain({ data: [rawDraft], error: null });
    const profilesChain = queryChain({
      data: { email: 'alice@acme.com', role: 'client', company_id: 'comp-1' },
      error: null,
    });
    const schemasChain = queryChain({
      data: {
        slug: 'build-sheet',
        name: 'Build Sheet',
        document_number: 'FM015',
        document_revision: 'B',
      },
      error: null,
    });

    mockFrom.mockImplementation((table: string) => {
      if (table === 'form_drafts') return draftsChain;
      if (table === 'profiles') return profilesChain;
      return schemasChain;
    });

    const result = await listDraftSubmissions({});

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: DRAFT_1,
      user_id: USER_1,
      form_schema_id: FORM_1,
      status: 'draft',
      is_live_draft: true,
      resume_href: '/forms/build-sheet',
      document_number: 'FM015',
      document_revision: 'B',
      user_email: 'alice@acme.com',
      user_role: 'client',
      created_at: '2026-10-02T09:30:00Z',
      updated_at: '2026-10-02T09:30:00Z',
      version: 0,
      reference: '',
    });
  });

  it('filters drafts by company slug and returns empty for an unknown company', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'companies') return queryChain({ data: null, error: null });
      return queryChain({ data: [], error: null });
    });

    expect(await listDraftSubmissions({ company: 'missing' })).toEqual([]);
    expect(mockFrom).not.toHaveBeenCalledWith('form_drafts');

    vi.clearAllMocks();
    const otherDraft = { ...rawDraft, id: 'd2', user_id: 'user-2' };
    const profilesChain = queryChain({ data: null, error: null });
    profilesChain.maybeSingle
      .mockResolvedValueOnce({ data: { email: 'a@acme.com', role: 'client', company_id: 'comp-1' }, error: null })
      .mockResolvedValueOnce({ data: { email: 'b@other.com', role: 'client', company_id: 'comp-2' }, error: null });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'companies') {
        return queryChain({ data: { id: 'comp-1', name: 'Acme', slug: 'acme' }, error: null });
      }
      if (table === 'form_drafts') return queryChain({ data: [rawDraft, otherDraft], error: null });
      if (table === 'profiles') return profilesChain;
      return queryChain({ data: null, error: null });
    });

    const filtered = await listDraftSubmissions({ company: 'acme' });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe(DRAFT_1);
    expect(filtered[0].resume_href).toBe('/forms');
  });

  it('applies user_id, date range, and search filters', async () => {
    const draftsChain = queryChain({ data: [rawDraft], error: null });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'form_drafts') return draftsChain;
      if (table === 'profiles') {
        return queryChain({ data: { email: 'alice@acme.com', role: 'client', company_id: null }, error: null });
      }
      return queryChain({ data: { slug: 'build-sheet', name: 'Build Sheet', document_number: 'FM015', document_revision: null }, error: null });
    });

    const matched = await listDraftSubmissions({
      user_id: USER_1,
      date_from: '2026-10-01T00:00:00Z',
      date_to: '2026-10-03T00:00:00Z',
      search: 'qp-900',
    });

    expect(draftsChain.eq).toHaveBeenCalledWith('user_id', USER_1);
    expect(draftsChain.gte).toHaveBeenCalledWith('last_saved_at', '2026-10-01T00:00:00Z');
    expect(draftsChain.lte).toHaveBeenCalledWith('last_saved_at', '2026-10-03T00:00:00Z');
    expect(matched).toHaveLength(1);

    const unmatched = await listDraftSubmissions({ search: 'nonexistent' });
    expect(unmatched).toEqual([]);
  });

  it('throws on a form_drafts database error and returns empty when data is null', async () => {
    mockFrom.mockReturnValue(queryChain({ data: null, error: { message: 'drafts down' } }));
    await expect(listDraftSubmissions({})).rejects.toThrow('drafts down');

    mockFrom.mockReturnValue(queryChain({ data: null, error: null }));
    expect(await listDraftSubmissions({})).toEqual([]);
  });
});

describe('listMyDraftSubmissions', () => {
  beforeEach(() => vi.clearAllMocks());

  it('scopes to the user id and strips internal admin fields', async () => {
    const draftsChain = queryChain({
      data: [{ ...rawDraft, last_saved_at: null, data: null }],
      error: null,
    });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'form_drafts') return draftsChain;
      return queryChain({ data: { slug: 'build-sheet', name: 'Build Sheet', document_number: 'FM015', document_revision: 'A' }, error: null });
    });

    const result = await listMyDraftSubmissions(USER_1, {
      date_from: '2026-10-01T00:00:00Z',
      date_to: '2026-10-05T00:00:00Z',
      search: 'FM015',
    });

    expect(draftsChain.eq).toHaveBeenCalledWith('user_id', USER_1);
    expect(result).toHaveLength(1);
    expect(result[0]).not.toHaveProperty('review_notes');
    expect(result[0]).not.toHaveProperty('reviewed_by');
    expect(result[0].is_live_draft).toBe(true);
    expect(result[0].resume_href).toBe('/forms/build-sheet');
    expect(result[0].created_at).toBe('2026-10-02T09:00:00Z');
    expect(result[0].form_data).toEqual({});
  });

  it('throws on database error and returns empty when no drafts match', async () => {
    mockFrom.mockReturnValue(queryChain({ data: null, error: { message: 'boom' } }));
    await expect(listMyDraftSubmissions(USER_1, {})).rejects.toThrow('boom');

    mockFrom.mockReturnValue(queryChain({ data: [], error: null }));
    expect(await listMyDraftSubmissions(USER_1, {})).toEqual([]);
  });
});

describe('getDraftSubmission', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns null when no draft exists for the id', async () => {
    mockFrom.mockReturnValue(queryChain({ data: null, error: null }));
    expect(await getDraftSubmission(DRAFT_1)).toBeNull();
  });

  it('throws on database error', async () => {
    mockFrom.mockReturnValue(queryChain({ data: null, error: { message: 'db error' } }));
    await expect(getDraftSubmission(DRAFT_1)).rejects.toThrow('db error');
  });

  it('returns the enriched draft submission when found', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'form_drafts') return queryChain({ data: rawDraft, error: null });
      if (table === 'profiles') return queryChain({ data: { email: 'alice@acme.com', role: 'client', company_id: null }, error: null });
      return queryChain({ data: { slug: 'build-sheet', name: 'Build Sheet', document_number: 'FM015', document_revision: 'B' }, error: null });
    });

    const draft = await getDraftSubmission(DRAFT_1);
    expect(draft).toMatchObject({
      id: DRAFT_1,
      status: 'draft',
      is_live_draft: true,
      user_email: 'alice@acme.com',
      document_number: 'FM015',
    });
  });

  it('handles missing profile, form metadata, pins, and fallback timestamps', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'form_drafts') {
        return queryChain({
          data: {
            ...rawDraft,
            last_saved_at: null,
            updated_at: '',
            module_revisions: undefined,
            flow_version: undefined,
          },
          error: null,
        });
      }
      return queryChain({ data: null, error: null });
    });

    const draft = await getDraftSubmission(DRAFT_1);
    expect(draft).toMatchObject({
      id: DRAFT_1,
      user_email: '',
      user_role: '',
      module_revisions: null,
      flow_version: null,
      created_at: '2026-10-01T08:00:00Z',
    });
  });
});
