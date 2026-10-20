// Unit tests for formService.deleteFormSchema (soft delete)

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { deleteFormSchema } from '@/lib/forms/formService';
import { FormNotFoundError } from '@/lib/forms/formErrors';

const mockSupabase = vi.hoisted(() => ({
  from: vi.fn(),
}));

const mockAudit = vi.hoisted(() => vi.fn());

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

vi.mock('@/lib/audit/auditService', () => ({
  createAuditLogEntry: mockAudit,
}));

const currentRow = {
  id: 'form-1',
  name: 'Form',
  slug: 'form',
  description: null,
  version: 1,
  schema: { steps: [] },
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  created_by: 'user-1',
};

function readChain(result: { data: unknown; error: unknown }) {
  return {
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        is: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue(result),
        }),
      }),
    }),
  };
}

describe('deleteFormSchema', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('soft-deletes the form by setting deleted_at and audits a DELETE', async () => {
    const isMock = vi.fn().mockResolvedValue({ error: null });
    const eqMock = vi.fn().mockReturnValue({ is: isMock });
    const updateMock = vi.fn().mockReturnValue({ eq: eqMock });
    mockSupabase.from
      .mockReturnValueOnce(readChain({ data: currentRow, error: null }))
      .mockReturnValueOnce({ update: updateMock });

    await deleteFormSchema('form-1', { editedBy: 'dev-1' });

    expect(updateMock).toHaveBeenCalledWith({ deleted_at: expect.any(String) });
    expect(eqMock).toHaveBeenCalledWith('id', 'form-1');
    expect(isMock).toHaveBeenCalledWith('deleted_at', null);
    expect(mockAudit).toHaveBeenCalledWith({
      user_id: 'dev-1',
      action: 'DELETE',
      resource_type: 'form',
      resource_id: 'form-1',
      old_data: expect.objectContaining({ id: 'form-1' }),
      new_data: null,
    });
  });

  it('throws FormNotFoundError for a missing or already deleted form', async () => {
    mockSupabase.from.mockReturnValueOnce(
      readChain({ data: null, error: { code: 'PGRST116', message: 'none' } })
    );

    await expect(deleteFormSchema('missing', { editedBy: 'dev-1' })).rejects.toBeInstanceOf(FormNotFoundError);
    expect(mockAudit).not.toHaveBeenCalled();
  });

  it('throws when the soft delete fails and does not audit', async () => {
    const updateMock = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        is: vi.fn().mockResolvedValue({ error: { message: 'write failed' } }),
      }),
    });
    mockSupabase.from
      .mockReturnValueOnce(readChain({ data: currentRow, error: null }))
      .mockReturnValueOnce({ update: updateMock });

    await expect(deleteFormSchema('form-1', { editedBy: 'dev-1' })).rejects.toThrow('write failed');
    expect(mockAudit).not.toHaveBeenCalled();
  });
});
