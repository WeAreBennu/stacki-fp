// Unit tests for the customer-scoped submission reads (issue #13):
// listMySubmissions and getMySubmissionByReference always scope to the
// given user id and never return review_notes/reviewed_by/search_text.

import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockFrom = vi.fn();
const mockSupabase = { from: mockFrom };

vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => mockSupabase }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn() }));

const { listMySubmissions, getMySubmissionByReference } = await import('@/lib/submissions/submissionService');

const OWNER = '123e4567-e89b-12d3-a456-426614174001';

const rawRow = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  user_id: OWNER,
  status: 'submitted',
  form_data: { field1: 'value1' },
  review_notes: 'internal note',
  reviewed_by: 'staff-1',
  search_text: 'value1 internal note',
  reference: 'BS-ABC12345',
  created_at: '2026-09-15T10:00:00Z',
  updated_at: '2026-09-15T10:00:00Z',
};

describe('listMySubmissions', () => {
  beforeEach(() => vi.clearAllMocks());

  it('scopes the query to the given user id', async () => {
    const mockEq = vi.fn().mockReturnThis();
    const mockIn = vi.fn().mockReturnThis();
    const mockOrder = vi.fn().mockReturnThis();
    const mockRange = vi.fn().mockResolvedValue({ data: [rawRow], error: null, count: 1 });
    mockFrom.mockReturnValue({ select: vi.fn().mockReturnThis(), eq: mockEq, in: mockIn, order: mockOrder, range: mockRange, gte: vi.fn().mockReturnThis(), lte: vi.fn().mockReturnThis(), ilike: vi.fn().mockReturnThis() });

    const result = await listMySubmissions(OWNER, {});

    expect(mockFrom).toHaveBeenCalledWith('build_sheets');
    expect(mockEq).toHaveBeenCalledWith('user_id', OWNER);
    expect(result.total).toBe(1);
  });

  it('never returns review_notes, reviewed_by or search_text', async () => {
    mockFrom.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      ilike: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockResolvedValue({ data: [rawRow], error: null, count: 1 }),
    });

    const result = await listMySubmissions(OWNER, {});

    expect(result.submissions[0]).not.toHaveProperty('review_notes');
    expect(result.submissions[0]).not.toHaveProperty('reviewed_by');
    expect(result.submissions[0]).not.toHaveProperty('search_text');
    expect(result.submissions[0].reference).toBe('BS-ABC12345');
  });

  it('falls back to an empty list when the query resolves with no data and no error', async () => {
    mockFrom.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      ilike: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockResolvedValue({ data: null, error: null, count: null }),
    });

    const result = await listMySubmissions(OWNER, {});
    expect(result.submissions).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('throws on a database error', async () => {
    mockFrom.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      ilike: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockResolvedValue({ data: null, error: { message: 'boom' }, count: null }),
    });

    await expect(listMySubmissions(OWNER, {})).rejects.toThrow('boom');
  });

  it('applies status, date and search filters', async () => {
    const chain: any = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      ilike: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockResolvedValue({ data: [], error: null, count: 0 }),
    };
    mockFrom.mockReturnValue(chain);

    await listMySubmissions(OWNER, {
      status: ['submitted'],
      date_from: '2026-01-01T00:00:00.000Z',
      date_to: '2026-12-31T00:00:00.000Z',
      search: 'widget',
      page: 2,
      limit: 10,
    });

    expect(chain.in).toHaveBeenCalledWith('status', ['submitted']);
    expect(chain.gte).toHaveBeenCalledWith('created_at', '2026-01-01T00:00:00.000Z');
    expect(chain.lte).toHaveBeenCalledWith('created_at', '2026-12-31T00:00:00.000Z');
    expect(chain.ilike).toHaveBeenCalled();
    expect(chain.range).toHaveBeenCalledWith(10, 19);
  });
});

describe('getMySubmissionByReference', () => {
  beforeEach(() => vi.clearAllMocks());

  it('scopes the lookup to both reference and user id, and redacts internal fields', async () => {
    const mockEq = vi.fn().mockReturnThis();
    const mockSingle = vi.fn().mockResolvedValue({ data: rawRow, error: null });
    mockFrom.mockReturnValue({ select: vi.fn().mockReturnThis(), eq: mockEq, single: mockSingle });

    const result = await getMySubmissionByReference('BS-ABC12345', OWNER);

    expect(mockEq).toHaveBeenCalledWith('reference', 'BS-ABC12345');
    expect(mockEq).toHaveBeenCalledWith('user_id', OWNER);
    expect(result).not.toHaveProperty('review_notes');
    expect(result).not.toHaveProperty('reviewed_by');
  });

  it('returns null when nothing matches (not found or belongs to another user)', async () => {
    mockFrom.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: { code: 'PGRST116' } }),
    });

    const result = await getMySubmissionByReference('BS-NOPE0000', OWNER);
    expect(result).toBeNull();
  });

  it('throws on an unexpected database error', async () => {
    mockFrom.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: { code: 'OTHER', message: 'db down' } }),
    });

    await expect(getMySubmissionByReference('BS-ABC12345', OWNER)).rejects.toThrow('db down');
  });

  it('returns null when the query resolves with neither data nor an error', async () => {
    mockFrom.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: null }),
    });

    const result = await getMySubmissionByReference('BS-ABC12345', OWNER);
    expect(result).toBeNull();
  });
});
