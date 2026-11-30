// Unit tests for the edit request service (issue #88).

import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockFrom = vi.fn();
const mockSupabase = { from: mockFrom };
const mockCreateAuditLogEntry = vi.fn();

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));
vi.mock('@/lib/audit/auditService', () => ({
  createAuditLogEntry: (...args: unknown[]) => mockCreateAuditLogEntry(...args),
}));

const {
  createEditRequest,
  resolveEditRequest,
  listEditRequestsForSubmission,
  pendingEditRequestSubmissionIds,
  EditRequestNotAllowedError,
  EditRequestNotPendingError,
} = await import('@/lib/editRequests/editRequestService');

function selectSingleChain(result: { data: any; error: any }) {
  return { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), single: vi.fn().mockResolvedValue(result) };
}

describe('editRequestService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createEditRequest', () => {
    it('inserts a request and logs it, for the submission owner on a submitted row', async () => {
      const submissionChain = selectSingleChain({
        data: { id: 's1', user_id: 'u1', status: 'submitted' },
        error: null,
      });
      const insertChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: { id: 'r1', status: 'pending' }, error: null }),
      };
      mockFrom.mockImplementation((table: string) =>
        table === 'build_sheets' ? submissionChain : insertChain
      );

      const result = await createEditRequest({ submissionId: 's1', requestedBy: 'u1', message: 'Fix it' });

      expect(result.status).toBe('pending');
      expect(insertChain.insert).toHaveBeenCalledWith({
        submission_id: 's1',
        requested_by: 'u1',
        message: 'Fix it',
      });
      expect(mockCreateAuditLogEntry).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'INSERT', resource_type: 'submission_edit_request' })
      );
    });

    it('refuses when the submission belongs to someone else', async () => {
      mockFrom.mockReturnValue(selectSingleChain({ data: { id: 's1', user_id: 'other', status: 'submitted' }, error: null }));

      await expect(
        createEditRequest({ submissionId: 's1', requestedBy: 'u1', message: 'Fix it' })
      ).rejects.toThrow(EditRequestNotAllowedError);
    });

    it('refuses once the submission is no longer submitted', async () => {
      mockFrom.mockReturnValue(selectSingleChain({ data: { id: 's1', user_id: 'u1', status: 'under_review' }, error: null }));

      await expect(
        createEditRequest({ submissionId: 's1', requestedBy: 'u1', message: 'Fix it' })
      ).rejects.toThrow(EditRequestNotAllowedError);
    });

    it('refuses when the submission does not exist', async () => {
      mockFrom.mockReturnValue(selectSingleChain({ data: null, error: { message: 'not found' } }));

      await expect(
        createEditRequest({ submissionId: 'missing', requestedBy: 'u1', message: 'Fix it' })
      ).rejects.toThrow('Submission not found');
    });

    it('surfaces the database error from the insert', async () => {
      const submissionChain = selectSingleChain({ data: { id: 's1', user_id: 'u1', status: 'submitted' }, error: null });
      const insertChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: { message: 'db down' } }),
      };
      mockFrom.mockImplementation((table: string) => (table === 'build_sheets' ? submissionChain : insertChain));

      await expect(
        createEditRequest({ submissionId: 's1', requestedBy: 'u1', message: 'Fix it' })
      ).rejects.toThrow('db down');
    });
  });

  describe('listEditRequestsForSubmission', () => {
    it('lists requests newest first', async () => {
      const chain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: [{ id: 'r1' }], error: null }),
      };
      mockFrom.mockReturnValue(chain);

      const result = await listEditRequestsForSubmission('s1');

      expect(chain.order).toHaveBeenCalledWith('created_at', { ascending: false });
      expect(result).toEqual([{ id: 'r1' }]);
    });

    it('surfaces the database error', async () => {
      const chain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: null, error: { message: 'db down' } }),
      };
      mockFrom.mockReturnValue(chain);

      await expect(listEditRequestsForSubmission('s1')).rejects.toThrow('db down');
    });
  });

  describe('pendingEditRequestSubmissionIds', () => {
    it('returns an empty set without querying for no ids', async () => {
      const result = await pendingEditRequestSubmissionIds([]);
      expect(result).toEqual(new Set());
      expect(mockFrom).not.toHaveBeenCalled();
    });

    it('returns the submission ids with a pending request', async () => {
      const chain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        in: vi.fn().mockResolvedValue({ data: [{ submission_id: 's1' }, { submission_id: 's2' }], error: null }),
      };
      mockFrom.mockReturnValue(chain);

      const result = await pendingEditRequestSubmissionIds(['s1', 's2', 's3']);

      expect(result).toEqual(new Set(['s1', 's2']));
    });

    it('surfaces the database error', async () => {
      const chain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        in: vi.fn().mockResolvedValue({ data: null, error: { message: 'db down' } }),
      };
      mockFrom.mockReturnValue(chain);

      await expect(pendingEditRequestSubmissionIds(['s1'])).rejects.toThrow('db down');
    });

    it('returns an empty set when data comes back null without an error', async () => {
      const chain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        in: vi.fn().mockResolvedValue({ data: null, error: null }),
      };
      mockFrom.mockReturnValue(chain);

      const result = await pendingEditRequestSubmissionIds(['s1']);

      expect(result).toEqual(new Set());
    });
  });

  describe('resolveEditRequest', () => {
    it('approves a pending request and logs the change', async () => {
      const readChain = selectSingleChain({ data: { id: 'r1', status: 'pending' }, error: null });
      const updateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: { id: 'r1', status: 'approved' }, error: null }),
      };
      let call = 0;
      mockFrom.mockImplementation(() => (call++ === 0 ? readChain : updateChain));

      const result = await resolveEditRequest('r1', { status: 'approved', resolvedBy: 'admin1' });

      expect(result.status).toBe('approved');
      expect(updateChain.update).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'approved', resolved_by: 'admin1' })
      );
      expect(mockCreateAuditLogEntry).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'UPDATE', resource_type: 'submission_edit_request' })
      );
    });

    it('refuses to resolve a request that does not exist', async () => {
      mockFrom.mockReturnValue(selectSingleChain({ data: null, error: { message: 'not found' } }));

      await expect(
        resolveEditRequest('missing', { status: 'approved', resolvedBy: 'admin1' })
      ).rejects.toThrow('Edit request not found');
    });

    it('refuses to resolve a request twice', async () => {
      mockFrom.mockReturnValue(selectSingleChain({ data: { id: 'r1', status: 'approved' }, error: null }));

      await expect(
        resolveEditRequest('r1', { status: 'declined', resolvedBy: 'admin1' })
      ).rejects.toThrow(EditRequestNotPendingError);
    });

    it('surfaces the database error from the update', async () => {
      const readChain = selectSingleChain({ data: { id: 'r1', status: 'pending' }, error: null });
      const updateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: { message: 'db down' } }),
      };
      let call = 0;
      mockFrom.mockImplementation(() => (call++ === 0 ? readChain : updateChain));

      await expect(
        resolveEditRequest('r1', { status: 'approved', resolvedBy: 'admin1' })
      ).rejects.toThrow('db down');
    });
  });
});
