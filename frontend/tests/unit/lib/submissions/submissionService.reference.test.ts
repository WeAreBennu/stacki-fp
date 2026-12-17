import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockFrom = vi.fn();
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ from: mockFrom }) }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn() }));

const { getSubmissionByReference } = await import('@/lib/submissions/submissionService');

describe('getSubmissionByReference', () => {
  beforeEach(() => vi.clearAllMocks());

  it('loads a submission by its human-readable reference with profile details', async () => {
    const eq = vi.fn().mockReturnThis();
    mockFrom
      .mockReturnValueOnce({
        select: vi.fn().mockReturnThis(),
        eq,
        single: vi.fn().mockResolvedValue({
          data: { id: 'sub-1', user_id: 'u-1', reference: 'BS-ABC123', search_text: 'hidden' },
          error: null,
        }),
      })
      .mockReturnValueOnce({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: { email: 'c@example.com', role: 'client' }, error: null }),
      });

    const result = await getSubmissionByReference('BS-ABC123');
    expect(eq).toHaveBeenCalledWith('reference', 'BS-ABC123');
    expect(result).toEqual({
      id: 'sub-1',
      user_id: 'u-1',
      reference: 'BS-ABC123',
      user_email: 'c@example.com',
      user_role: 'client',
    });
  });

  it('returns null when no submission matches the reference', async () => {
    mockFrom.mockReturnValueOnce({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: { code: 'PGRST116' } }),
    });

    expect(await getSubmissionByReference('BS-MISSING')).toBeNull();
  });
});
