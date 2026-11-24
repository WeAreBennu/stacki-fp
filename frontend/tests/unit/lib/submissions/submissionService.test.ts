// Unit tests for submission service
// Part of Issue #15 - Implement Admin Submission Management

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { SubmissionFilters, BulkUpdateInput } from '@/lib/submissions/types';

// Mock Supabase client
const mockFrom = vi.fn();
const mockSupabase = {
  from: mockFrom,
};

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

// Import after mock
const {
  listSubmissions,
  getSubmission,
  bulkUpdateSubmissions,
} = await import('@/lib/submissions/submissionService');

const mockSubmissions = [
  {
    id: '123e4567-e89b-12d3-a456-426614174000',
    user_id: '123e4567-e89b-12d3-a456-426614174001',
    status: 'submitted',
    form_data: { field1: 'value1' },
    reviewed_by: null,
    review_notes: null,
    created_at: '2026-09-15T10:00:00Z',
    updated_at: '2026-09-15T10:00:00Z',
    submitted_at: '2026-09-15T10:00:00Z',
    profiles: {
      email: 'user@example.com',
      role: 'client',
    },
  },
];

function mockProfilesChain(email = 'user@example.com', role = 'client') {
  return {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: { email, role }, error: null }),
  };
}

describe('submissionService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listSubmissions', () => {
    it('should fetch all submissions with default pagination', async () => {
      const mockSelect = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockReturnThis();
      const mockRange = vi.fn().mockResolvedValue({ data: mockSubmissions, error: null, count: 1 });
      const profilesChain = mockProfilesChain();

      mockSupabase.from.mockImplementation((table: string) =>
        table === 'profiles'
          ? profilesChain
          : { select: mockSelect, order: mockOrder, range: mockRange }
      );

      const result = await listSubmissions({});

      expect(mockSupabase.from).toHaveBeenCalledWith('build_sheets');
      expect(result.submissions).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(50);
    });

    it('filters by company slug and names the company (#199)', async () => {
      const mockEq = vi.fn().mockReturnThis();
      const mockRange = vi.fn().mockResolvedValue({ data: [], error: null, count: 0 });
      const company = { id: 'c1', name: 'Acme', slug: 'acme' };
      mockSupabase.from.mockImplementation((table: string) =>
        table === 'companies'
          ? { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data: company, error: null }) }
          : { select: vi.fn().mockReturnThis(), eq: mockEq, order: vi.fn().mockReturnThis(), range: mockRange }
      );

      const result = await listSubmissions({ company: 'acme' });

      expect(mockEq).toHaveBeenCalledWith('company_id', 'c1');
      expect(result.company).toEqual(company);
    });

    it('answers an empty list without a query for an unknown company slug', async () => {
      mockSupabase.from.mockImplementation(() => ({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      }));

      const result = await listSubmissions({ company: 'nope', page: 1, limit: 10 });

      expect(result).toEqual({ submissions: [], total: 0, page: 1, limit: 10, totalPages: 0, company: null });
      expect(mockSupabase.from).not.toHaveBeenCalledWith('build_sheets');
    });

    it('searches search_text with a single escaped ilike, never or()', async () => {
      const mockIlike = vi.fn().mockReturnThis();
      const mockOr = vi.fn().mockReturnThis();
      const mockRange = vi.fn().mockResolvedValue({ data: [], error: null, count: 0 });

      mockSupabase.from.mockImplementation(() => ({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        ilike: mockIlike,
        or: mockOr,
        order: vi.fn().mockReturnThis(),
        range: mockRange,
      }));

      await listSubmissions({ search: 'a,b)%' });

      expect(mockIlike).toHaveBeenCalledWith('search_text', '%a,b)\\%%');
      expect(mockOr).not.toHaveBeenCalled();
    });

    it('should apply status filter', async () => {
      const mockSelect = vi.fn().mockReturnThis();
      const mockIn = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockReturnThis();
      const mockRange = vi.fn().mockResolvedValue({ data: mockSubmissions, error: null, count: 1 });
      const profilesChain = mockProfilesChain();

      mockSupabase.from.mockImplementation((table: string) =>
        table === 'profiles'
          ? profilesChain
          : { select: mockSelect, in: mockIn, order: mockOrder, range: mockRange }
      );

      const filters: SubmissionFilters = {
        status: ['submitted', 'approved'],
      };

      await listSubmissions(filters);

      expect(mockIn).toHaveBeenCalledWith('status', ['submitted', 'approved']);
    });

    it('should apply user_id filter', async () => {
      const mockSelect = vi.fn().mockReturnThis();
      const mockEq = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockReturnThis();
      const mockRange = vi.fn().mockResolvedValue({ data: mockSubmissions, error: null, count: 1 });
      const profilesChain = mockProfilesChain();

      mockSupabase.from.mockImplementation((table: string) =>
        table === 'profiles'
          ? profilesChain
          : { select: mockSelect, eq: mockEq, order: mockOrder, range: mockRange }
      );

      const filters: SubmissionFilters = {
        user_id: '123e4567-e89b-12d3-a456-426614174001',
      };

      await listSubmissions(filters);

      expect(mockEq).toHaveBeenCalledWith('user_id', '123e4567-e89b-12d3-a456-426614174001');
    });

    it('should apply pagination', async () => {
      const mockSelect = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockReturnThis();
      const mockRange = vi.fn().mockResolvedValue({ data: mockSubmissions, error: null, count: 100 });
      const profilesChain = mockProfilesChain();

      mockSupabase.from.mockImplementation((table: string) =>
        table === 'profiles'
          ? profilesChain
          : { select: mockSelect, order: mockOrder, range: mockRange }
      );

      const filters: SubmissionFilters = {
        page: 2,
        limit: 25,
      };

      await listSubmissions(filters);

      expect(mockRange).toHaveBeenCalledWith(25, 49); // page 2, limit 25
    });

    it('filters by created_at range when date_from and date_to are given', async () => {
      const mockGte = vi.fn().mockReturnThis();
      const mockLte = vi.fn().mockReturnThis();
      const mockRange = vi.fn().mockResolvedValue({ data: [], error: null, count: 0 });
      const profilesChain = mockProfilesChain();

      mockSupabase.from.mockImplementation((table: string) =>
        table === 'profiles'
          ? profilesChain
          : { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), gte: mockGte, lte: mockLte, order: vi.fn().mockReturnThis(), range: mockRange }
      );

      await listSubmissions({ date_from: '2026-01-01', date_to: '2026-12-31' });

      expect(mockGte).toHaveBeenCalledWith('created_at', '2026-01-01');
      expect(mockLte).toHaveBeenCalledWith('created_at', '2026-12-31');
    });

    it('should throw error when fetch fails', async () => {
      const mockSelect = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockReturnThis();
      const mockRange = vi.fn().mockResolvedValue({ data: null, error: { message: 'Database error' } });
      
      mockSupabase.from.mockReturnValue({
        select: mockSelect,
        order: mockOrder,
        range: mockRange,
      });

      await expect(listSubmissions({})).rejects.toThrow('Database error');
    });
  });

  describe('getSubmission', () => {
    it('should fetch single submission by id', async () => {
      const mockSelect = vi.fn().mockReturnThis();
      const mockEq = vi.fn().mockReturnThis();
      const mockSingle = vi.fn().mockResolvedValue({ data: mockSubmissions[0], error: null });
      const profilesChain = mockProfilesChain();

      mockSupabase.from.mockImplementation((table: string) =>
        table === 'profiles'
          ? profilesChain
          : { select: mockSelect, eq: mockEq, single: mockSingle }
      );

      const result = await getSubmission('123e4567-e89b-12d3-a456-426614174000');

      expect(mockSupabase.from).toHaveBeenCalledWith('build_sheets');
      expect(mockEq).toHaveBeenCalledWith('id', '123e4567-e89b-12d3-a456-426614174000');
      expect(result).toMatchObject({
        id: '123e4567-e89b-12d3-a456-426614174000',
        user_email: 'user@example.com',
        user_role: 'client',
      });
    });

    it('should return null when submission not found', async () => {
      const mockSelect = vi.fn().mockReturnThis();
      const mockEq = vi.fn().mockReturnThis();
      const mockSingle = vi.fn().mockResolvedValue({ data: null, error: null });
      
      mockSupabase.from.mockReturnValue({
        select: mockSelect,
        eq: mockEq,
        single: mockSingle,
      });

      const result = await getSubmission('123e4567-e89b-12d3-a456-426614174000');

      expect(result).toBeNull();
    });

    it('should throw error when fetch fails', async () => {
      const mockSelect = vi.fn().mockReturnThis();
      const mockEq = vi.fn().mockReturnThis();
      const mockSingle = vi.fn().mockResolvedValue({ data: null, error: { message: 'Database error' } });
      
      mockSupabase.from.mockReturnValue({
        select: mockSelect,
        eq: mockEq,
        single: mockSingle,
      });

      await expect(getSubmission('123e4567-e89b-12d3-a456-426614174000')).rejects.toThrow('Database error');
    });
  });

  // updateSubmission now requires concurrency/audit context (optimistic
  // version check, edit reason, audit_log + submission_versions writes -
  // see #10/#45) - covered comprehensively in its own file:
  // submissionService/updateSubmission.test.ts

  describe('bulkUpdateSubmissions', () => {
    it('should update multiple submissions', async () => {
      const mockUpdate = vi.fn().mockReturnThis();
      const mockIn = vi.fn().mockResolvedValue({ data: mockSubmissions, error: null });
      
      mockSupabase.from.mockReturnValue({
        update: mockUpdate,
        in: mockIn,
      });

      const input: BulkUpdateInput = {
        ids: ['123e4567-e89b-12d3-a456-426614174000'],
        status: 'approved',
      };

      await bulkUpdateSubmissions(input);

      expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ status: 'approved' }));
      expect(mockIn).toHaveBeenCalledWith('id', input.ids);
    });

    it('includes review_notes in the update when provided', async () => {
      const mockUpdate = vi.fn().mockReturnThis();
      const mockIn = vi.fn().mockResolvedValue({ data: mockSubmissions, error: null });

      mockSupabase.from.mockReturnValue({
        update: mockUpdate,
        in: mockIn,
      });

      const input: BulkUpdateInput = {
        ids: ['123e4567-e89b-12d3-a456-426614174000'],
        status: 'approved',
        review_notes: 'Batch approved',
      };

      await bulkUpdateSubmissions(input);

      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({ review_notes: 'Batch approved' })
      );
    });

    it('should throw error when bulk update fails', async () => {
      const mockUpdate = vi.fn().mockReturnThis();
      const mockIn = vi.fn().mockResolvedValue({ data: null, error: { message: 'Bulk update failed' } });
      
      mockSupabase.from.mockReturnValue({
        update: mockUpdate,
        in: mockIn,
      });

      const input: BulkUpdateInput = {
        ids: ['123e4567-e89b-12d3-a456-426614174000'],
        status: 'approved',
      };

      await expect(bulkUpdateSubmissions(input)).rejects.toThrow('Bulk update failed');
    });
  });
});
