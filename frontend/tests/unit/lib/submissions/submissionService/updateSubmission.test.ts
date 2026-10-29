// Unit tests for submissionService.updateSubmission - optimistic
// concurrency control (#10) plus audit logging and version history (#45).
//
// Previously this did a blind `.update(input).eq('id', id)` with no version
// check at all: two admins editing the same submission would silently
// clobber each other with no warning, nothing was ever written to
// audit_log, and submission_versions (despite having full RLS) was never
// written to either.

import { describe, it, expect, beforeEach, vi } from 'vitest';

const mockSupabase = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

const mockCreateAuditLogEntry = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('@/lib/audit/auditService', () => ({
  createAuditLogEntry: mockCreateAuditLogEntry,
}));

import {
  updateSubmission,
  SubmissionConflictError,
} from '@/lib/submissions/submissionService';

const currentRow = {
  id: 'sub-1',
  user_id: 'user-1',
  form_id: null,
  form_schema_id: 'form-1',
  status: 'submitted',
  form_data: { width: 10 },
  review_notes: null,
  reviewed_by: null,
  version: 3,
  created_at: 't',
  updated_at: 't',
};

function mockGetSubmissionChain(row: any) {
  return {
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({ data: row, error: row ? null : { code: 'PGRST116' } }),
      }),
    }),
  };
}

function mockProfilesChain() {
  return {
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({ data: { email: 'u@b.com', role: 'client' }, error: null }),
      }),
    }),
  };
}

function mockUpdateChain(result: { data: any; error: any }) {
  const eqVersion = vi.fn().mockReturnValue({
    select: vi.fn().mockReturnValue({
      single: vi.fn().mockResolvedValue(result),
    }),
  });
  const eqId = vi.fn().mockReturnValue({ eq: eqVersion });
  return { update: vi.fn().mockReturnValue({ eq: eqId }), _eqId: eqId, _eqVersion: eqVersion };
}

describe('updateSubmission', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('applies the update and increments version when expectedVersion matches', async () => {
    const updatedRow = { ...currentRow, status: 'approved', version: 4 };
    const updateChain = mockUpdateChain({ data: updatedRow, error: null });

    let callCount = 0;
    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'profiles') return mockProfilesChain();
      callCount += 1;
      // First call to build_sheets is the getSubmission() read, second is the update.
      return callCount === 1 ? mockGetSubmissionChain(currentRow) : updateChain;
    });

    const result = await updateSubmission(
      'sub-1',
      { status: 'approved' },
      { editedBy: 'admin-1', editReason: 'Reviewed and approved', expectedVersion: 3 }
    );

    expect(updateChain.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'approved', version: 4 })
    );
    expect(updateChain._eqId).toHaveBeenCalledWith('id', 'sub-1');
    expect(updateChain._eqVersion).toHaveBeenCalledWith('version', 3);
    expect(result).toEqual(updatedRow);
  });

  it('records an audit_log entry for every update', async () => {
    const updatedRow = { ...currentRow, status: 'approved', version: 4 };
    const updateChain = mockUpdateChain({ data: updatedRow, error: null });
    let callCount = 0;
    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'profiles') return mockProfilesChain();
      callCount += 1;
      return callCount === 1 ? mockGetSubmissionChain(currentRow) : updateChain;
    });

    await updateSubmission(
      'sub-1',
      { status: 'approved' },
      { editedBy: 'admin-1', editReason: 'Reviewed and approved', expectedVersion: 3 }
    );

    expect(mockCreateAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'admin-1',
      action: 'UPDATE',
      resource_type: 'submission',
      resource_id: 'sub-1',
      // old_data comes from getSubmission(), which enriches the raw row
      // with user_email/user_role for display purposes elsewhere.
      old_data: { ...currentRow, user_email: 'u@b.com', user_role: 'client' },
      new_data: updatedRow,
    });
  });

  it('records a submission_versions row when form_data changes', async () => {
    const updatedRow = { ...currentRow, form_data: { width: 12 }, version: 4 };
    const updateChain = mockUpdateChain({ data: updatedRow, error: null });
    const versionsInsert = vi.fn().mockResolvedValue({ error: null });
    let callCount = 0;
    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'profiles') return mockProfilesChain();
      if (table === 'submission_versions') return { insert: versionsInsert };
      callCount += 1;
      return callCount === 1 ? mockGetSubmissionChain(currentRow) : updateChain;
    });

    await updateSubmission(
      'sub-1',
      { form_data: { width: 12 } },
      { editedBy: 'admin-1', editReason: 'Customer requested a spec change', expectedVersion: 3 }
    );

    expect(versionsInsert).toHaveBeenCalledWith({
      submission_id: 'sub-1',
      edited_by: 'admin-1',
      edit_reason: 'Customer requested a spec change',
      old_data: { width: 10 },
      new_data: { width: 12 },
    });
  });

  it('records an empty reason on the version row when none is given', async () => {
    const updatedRow = { ...currentRow, form_data: { width: 12 }, version: 4 };
    const updateChain = mockUpdateChain({ data: updatedRow, error: null });
    const versionsInsert = vi.fn().mockResolvedValue({ error: null });
    let callCount = 0;
    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'profiles') return mockProfilesChain();
      if (table === 'submission_versions') return { insert: versionsInsert };
      callCount += 1;
      return callCount === 1 ? mockGetSubmissionChain(currentRow) : updateChain;
    });

    // updateSubmissionSchema requires a reason for form_data edits; the
    // service still writes a valid row if a caller leaves it out.
    await updateSubmission('sub-1', { form_data: { width: 12 } }, { editedBy: 'admin-1', expectedVersion: 3 });

    expect(versionsInsert).toHaveBeenCalledWith(expect.objectContaining({ edit_reason: '' }));
  });

  it('does not record a version row when only status changes (no form_data edit)', async () => {
    const updatedRow = { ...currentRow, status: 'approved', version: 4 };
    const updateChain = mockUpdateChain({ data: updatedRow, error: null });
    const versionsInsert = vi.fn();
    let callCount = 0;
    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'profiles') return mockProfilesChain();
      if (table === 'submission_versions') return { insert: versionsInsert };
      callCount += 1;
      return callCount === 1 ? mockGetSubmissionChain(currentRow) : updateChain;
    });

    await updateSubmission(
      'sub-1',
      { status: 'approved' },
      { editedBy: 'admin-1', editReason: 'Reviewed and approved', expectedVersion: 3 }
    );

    expect(versionsInsert).not.toHaveBeenCalled();
  });

  it('throws SubmissionConflictError with the current row when expectedVersion is stale', async () => {
    mockSupabase.from.mockImplementation((table: string) =>
      table === 'profiles' ? mockProfilesChain() : mockGetSubmissionChain(currentRow)
    );

    await expect(
      updateSubmission(
        'sub-1',
        { status: 'approved' },
        { editedBy: 'admin-1', editReason: 'x', expectedVersion: 1 } // real version is 3
      )
    ).rejects.toThrow(SubmissionConflictError);
  });

  it('throws SubmissionConflictError when the update itself matches zero rows (lost the race)', async () => {
    // The version check passes, but the actual UPDATE's WHERE (id AND
    // version) matches nothing - someone else updated in between.
    const updateChain = mockUpdateChain({ data: null, error: { code: 'PGRST116' } });
    let buildSheetsCall = 0;
    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'profiles') return mockProfilesChain();
      buildSheetsCall += 1;
      if (buildSheetsCall === 1) return mockGetSubmissionChain(currentRow);
      if (buildSheetsCall === 2) return updateChain;
      // Re-fetch after losing the race
      return mockGetSubmissionChain({ ...currentRow, version: 4, status: 'rejected' });
    });

    await expect(
      updateSubmission(
        'sub-1',
        { status: 'approved' },
        { editedBy: 'admin-1', editReason: 'x', expectedVersion: 3 }
      )
    ).rejects.toThrow(SubmissionConflictError);
  });

  it('throws not found (not a conflict) when the row is deleted while we race for it', async () => {
    // Version check passes, the UPDATE matches nothing, and the re-fetch
    // finds no row: there is no latest version to show a conflict against.
    const updateChain = mockUpdateChain({ data: null, error: { code: 'PGRST116' } });
    let buildSheetsCall = 0;
    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'profiles') return mockProfilesChain();
      buildSheetsCall += 1;
      if (buildSheetsCall === 1) return mockGetSubmissionChain(currentRow);
      if (buildSheetsCall === 2) return updateChain;
      return mockGetSubmissionChain(null);
    });

    const attempt = updateSubmission(
      'sub-1',
      { status: 'approved' },
      { editedBy: 'admin-1', editReason: 'x', expectedVersion: 3 }
    );
    await expect(attempt).rejects.toThrow('Submission not found');
    await expect(attempt).rejects.not.toBeInstanceOf(SubmissionConflictError);
    expect(mockCreateAuditLogEntry).not.toHaveBeenCalled();
  });

  it('throws when the submission does not exist', async () => {
    mockSupabase.from.mockImplementation((table: string) =>
      table === 'profiles' ? mockProfilesChain() : mockGetSubmissionChain(null)
    );

    await expect(
      updateSubmission('missing-id', { status: 'approved' }, {
        editedBy: 'admin-1',
        editReason: 'x',
        expectedVersion: 1,
      })
    ).rejects.toThrow('Submission not found');
  });

  it('throws a plain error when the update fails for a non-conflict reason', async () => {
    const updateChain = mockUpdateChain({ data: null, error: { code: '23505', message: 'constraint violation' } });
    let callCount = 0;
    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'profiles') return mockProfilesChain();
      callCount += 1;
      return callCount === 1 ? mockGetSubmissionChain(currentRow) : updateChain;
    });

    await expect(
      updateSubmission('sub-1', { status: 'approved' }, {
        editedBy: 'admin-1',
        editReason: 'x',
        expectedVersion: 3,
      })
    ).rejects.toThrow('constraint violation');
  });
});
