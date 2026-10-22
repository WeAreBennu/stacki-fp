// Unit tests for rollbackFormSchema: restores a revision as a NEW revision

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { rollbackFormSchema } from '@/lib/forms/rollbackFormSchema';
import { FormNotFoundError, FormVersionNotFoundError } from '@/lib/forms/formErrors';

const mockGetVersion = vi.hoisted(() => vi.fn());
const mockUpdate = vi.hoisted(() => vi.fn());

vi.mock('@/lib/forms/formSchemaVersions', () => ({
  getFormSchemaVersion: mockGetVersion,
}));

vi.mock('@/lib/forms/formService', () => ({
  updateFormSchema: mockUpdate,
}));

const steps = [{ id: 'step_1', title: 'Step 1', fields: [] }];

const target = {
  id: 'v-1',
  form_schema_id: 'form-1',
  revision: 1,
  name: 'Original',
  description: 'Original description',
  version: 1,
  schema: { steps },
  steps,
  document_number: 'FM-1234',
  document_revision: 'A',
  edited_by: 'dev-0',
  edit_reason: 'Created',
  created_at: '2026-01-01T00:00:00Z',
};

describe('rollbackFormSchema', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('applies the chosen revision through updateFormSchema, which records a new revision', async () => {
    mockGetVersion.mockResolvedValue(target);
    mockUpdate.mockResolvedValue({ id: 'form-1' });

    const result = await rollbackFormSchema('form-1', 1, { editedBy: 'dev-1' });

    expect(mockGetVersion).toHaveBeenCalledWith('form-1', 1);
    expect(mockUpdate).toHaveBeenCalledWith(
      'form-1',
      {
        name: 'Original',
        description: 'Original description',
        documentNumber: 'FM-1234',
        documentRevision: 'A',
        version: 1,
        steps,
      },
      { editedBy: 'dev-1', editReason: 'Rollback to revision 1' }
    );
    expect(result).toEqual({ id: 'form-1' });
  });

  it('restores the document number/revision that was current at the target revision, not null', async () => {
    mockGetVersion.mockResolvedValue({ ...target, document_number: 'FM-9999', document_revision: 'C' });
    mockUpdate.mockResolvedValue({ id: 'form-1' });

    await rollbackFormSchema('form-1', 1, { editedBy: 'dev-1' });

    expect(mockUpdate.mock.calls[0][1].documentNumber).toBe('FM-9999');
    expect(mockUpdate.mock.calls[0][1].documentRevision).toBe('C');
  });

  it('leaves documentNumber/documentRevision undefined when the target revision had none', async () => {
    mockGetVersion.mockResolvedValue({ ...target, document_number: null, document_revision: null });
    mockUpdate.mockResolvedValue({ id: 'form-1' });

    await rollbackFormSchema('form-1', 1, { editedBy: 'dev-1' });

    expect(mockUpdate.mock.calls[0][1].documentNumber).toBeUndefined();
    expect(mockUpdate.mock.calls[0][1].documentRevision).toBeUndefined();
  });

  it('keeps the given reason and leaves the description undefined when the revision has none', async () => {
    mockGetVersion.mockResolvedValue({ ...target, description: null });
    mockUpdate.mockResolvedValue({ id: 'form-1' });

    await rollbackFormSchema('form-1', 1, { editedBy: 'dev-1', editReason: 'Bad edit' });

    expect(mockUpdate.mock.calls[0][1].description).toBeUndefined();
    expect(mockUpdate.mock.calls[0][2]).toEqual({ editedBy: 'dev-1', editReason: 'Bad edit' });
  });

  it('throws FormVersionNotFoundError when the revision does not exist', async () => {
    mockGetVersion.mockResolvedValue(null);

    await expect(rollbackFormSchema('form-1', 9, { editedBy: 'dev-1' })).rejects.toBeInstanceOf(
      FormVersionNotFoundError
    );
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('propagates FormNotFoundError from the update', async () => {
    mockGetVersion.mockResolvedValue(target);
    mockUpdate.mockRejectedValue(new FormNotFoundError());

    await expect(rollbackFormSchema('form-1', 1, { editedBy: 'dev-1' })).rejects.toBeInstanceOf(
      FormNotFoundError
    );
  });
});
