// Unit tests for submissionService's version-history functions (#45)

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createSubmissionVersion, listSubmissionVersions } from '@/lib/submissions/submissionService';

const mockSupabase = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

describe('createSubmissionVersion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('inserts a version row recording the edit', async () => {
    const insertMock = vi.fn().mockResolvedValue({ error: null });
    mockSupabase.from.mockReturnValue({ insert: insertMock });

    await createSubmissionVersion({
      submission_id: 'sub-1',
      edited_by: 'admin-1',
      edit_reason: 'Customer requested a spec change',
      old_data: { width: 10 },
      new_data: { width: 12 },
    });

    expect(mockSupabase.from).toHaveBeenCalledWith('submission_versions');
    expect(insertMock).toHaveBeenCalledWith({
      submission_id: 'sub-1',
      edited_by: 'admin-1',
      edit_reason: 'Customer requested a spec change',
      old_data: { width: 10 },
      new_data: { width: 12 },
    });
  });

  it('throws when the insert fails', async () => {
    mockSupabase.from.mockReturnValue({
      insert: vi.fn().mockResolvedValue({ error: { message: 'boom' } }),
    });

    await expect(
      createSubmissionVersion({
        submission_id: 'sub-1',
        edited_by: 'admin-1',
        edit_reason: 'x',
        old_data: {},
        new_data: {},
      })
    ).rejects.toThrow('boom');
  });
});

describe('listSubmissionVersions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns versions for a submission, newest first', async () => {
    const rows = [{ id: 'v1', submission_id: 'sub-1', edited_by: 'admin-1', edit_reason: 'x', old_data: {}, new_data: {}, created_at: 't' }];
    const orderMock = vi.fn().mockResolvedValue({ data: rows, error: null });
    const eqMock = vi.fn().mockReturnValue({ order: orderMock });
    mockSupabase.from.mockReturnValue({ select: vi.fn().mockReturnValue({ eq: eqMock }) });

    const result = await listSubmissionVersions('sub-1');

    expect(eqMock).toHaveBeenCalledWith('submission_id', 'sub-1');
    expect(orderMock).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(result).toEqual(rows);
  });

  it('throws when the query fails', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: null, error: { message: 'boom' } }),
        }),
      }),
    });

    await expect(listSubmissionVersions('sub-1')).rejects.toThrow('boom');
  });
});
