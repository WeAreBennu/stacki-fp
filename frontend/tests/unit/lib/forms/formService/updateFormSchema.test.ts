// Unit tests for formService.updateFormSchema

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { updateFormSchema } from '@/lib/forms/formService';
import { FormNotFoundError } from '@/lib/forms/formErrors';

const mockSupabase = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
}));

const mockAudit = vi.hoisted(() => vi.fn());

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

vi.mock('@/lib/audit/auditService', () => ({
  createAuditLogEntry: mockAudit,
}));

const steps = [{ id: 'step_1', title: 'Step 1', fields: [] }];

const currentRow = {
  id: 'form-1',
  name: 'Old Name',
  slug: 'old-name',
  description: 'Old description',
  version: 1,
  schema: { steps },
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  created_by: 'user-1',
};

const updatedRow = {
  ...currentRow,
  name: 'Updated Name',
  description: 'Updated description',
  version: 2,
  updated_at: '2026-01-02T00:00:00Z',
};

// getFormSchema (read of the current state) for the audit "old data"
function mockCurrent(result: { data: unknown; error: unknown }) {
  mockSupabase.from.mockReturnValue({
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        is: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue(result),
        }),
      }),
    }),
  });
}

describe('updateFormSchema', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('writes the update and its new revision in one RPC call', async () => {
    mockCurrent({ data: currentRow, error: null });
    mockSupabase.rpc.mockResolvedValue({ data: updatedRow, error: null });

    const result = await updateFormSchema(
      'form-1',
      { name: 'Updated Name', description: 'Updated description', version: 2, steps },
      { editedBy: 'dev-1', editReason: 'Fix labels' }
    );

    expect(mockSupabase.rpc).toHaveBeenCalledWith('update_form_schema_with_version', {
      p_id: 'form-1',
      p_name: 'Updated Name',
      p_description: 'Updated description',
      p_version: 2,
      p_schema: { steps },
      p_edited_by: 'dev-1',
      p_edit_reason: 'Fix labels',
      p_document_number: null,
      p_document_revision: null,
    });
    expect(result).toEqual({
      id: 'form-1',
      name: 'Updated Name',
      slug: 'old-name',
      description: 'Updated description',
      version: 2,
      kind: 'form',
      steps,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-02T00:00:00Z',
      created_by: 'user-1',
    });
  });

  it('uses a default reason and null description when none are given', async () => {
    mockCurrent({ data: currentRow, error: null });
    mockSupabase.rpc.mockResolvedValue({ data: updatedRow, error: null });

    await updateFormSchema('form-1', { name: 'X', version: 1, steps }, { editedBy: 'dev-1' });

    expect(mockSupabase.rpc.mock.calls[0][1]).toMatchObject({
      p_description: null,
      p_edit_reason: 'Updated',
    });
  });

  it('passes documentNumber and documentRevision through to the RPC', async () => {
    mockCurrent({ data: currentRow, error: null });
    mockSupabase.rpc.mockResolvedValue({ data: updatedRow, error: null });

    await updateFormSchema(
      'form-1',
      { name: 'Updated Name', version: 2, steps, documentNumber: 'FM-1234', documentRevision: 'A' },
      { editedBy: 'dev-1' }
    );

    expect(mockSupabase.rpc.mock.calls[0][1]).toMatchObject({
      p_document_number: 'FM-1234',
      p_document_revision: 'A',
    });
  });

  it('writes an UPDATE audit entry with the old and new state', async () => {
    mockCurrent({ data: currentRow, error: null });
    mockSupabase.rpc.mockResolvedValue({ data: updatedRow, error: null });

    await updateFormSchema('form-1', { name: 'Updated Name', version: 2, steps }, { editedBy: 'dev-1' });

    expect(mockAudit).toHaveBeenCalledWith({
      user_id: 'dev-1',
      action: 'UPDATE',
      resource_type: 'form',
      resource_id: 'form-1',
      old_data: expect.objectContaining({ id: 'form-1', name: 'Old Name' }),
      new_data: expect.objectContaining({ id: 'form-1', name: 'Updated Name' }),
    });
  });

  it('throws FormNotFoundError when the form does not exist', async () => {
    mockCurrent({ data: null, error: { code: 'PGRST116', message: 'none' } });

    await expect(
      updateFormSchema('missing-id', { name: 'X', version: 1, steps: [] }, { editedBy: 'dev-1' })
    ).rejects.toBeInstanceOf(FormNotFoundError);
    expect(mockSupabase.rpc).not.toHaveBeenCalled();
    expect(mockAudit).not.toHaveBeenCalled();
  });

  it('throws FormNotFoundError when the form is deleted between read and write (P0002)', async () => {
    mockCurrent({ data: currentRow, error: null });
    mockSupabase.rpc.mockResolvedValue({ data: null, error: { code: 'P0002', message: 'gone' } });

    await expect(
      updateFormSchema('form-1', { name: 'X', version: 1, steps }, { editedBy: 'dev-1' })
    ).rejects.toBeInstanceOf(FormNotFoundError);
    expect(mockAudit).not.toHaveBeenCalled();
  });

  it('throws when the RPC fails and does not audit', async () => {
    mockCurrent({ data: currentRow, error: null });
    mockSupabase.rpc.mockResolvedValue({ data: null, error: { code: 'XX000', message: 'boom' } });

    await expect(
      updateFormSchema('form-1', { name: 'X', version: 1, steps }, { editedBy: 'dev-1' })
    ).rejects.toThrow('boom');
    expect(mockAudit).not.toHaveBeenCalled();
  });
});
