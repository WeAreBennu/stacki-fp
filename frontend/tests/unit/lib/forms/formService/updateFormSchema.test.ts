// Unit tests for formService.updateFormSchema

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { updateFormSchema } from '@/lib/forms/formService';

const mockSupabase = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

describe('updateFormSchema', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates the schema row and returns the updated form', async () => {
    const mockRow = {
      id: 'form-1',
      name: 'Updated Name',
      description: 'Updated description',
      version: 2,
      schema: { steps: [{ id: 'step_1', title: 'Step 1', fields: [] }] },
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-02T00:00:00Z',
      created_by: 'user-1',
    };

    const updateMock = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: mockRow, error: null }),
        }),
      }),
    });
    mockSupabase.from.mockReturnValue({ update: updateMock });

    const result = await updateFormSchema('form-1', {
      name: 'Updated Name',
      description: 'Updated description',
      version: 2,
      steps: [{ id: 'step_1', title: 'Step 1', fields: [] }],
    });

    expect(mockSupabase.from).toHaveBeenCalledWith('form_schemas');
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Updated Name',
        description: 'Updated description',
        version: 2,
        schema: { steps: [{ id: 'step_1', title: 'Step 1', fields: [] }] },
      })
    );
    expect(result).toEqual({
      id: 'form-1',
      name: 'Updated Name',
      description: 'Updated description',
      version: 2,
      steps: [{ id: 'step_1', title: 'Step 1', fields: [] }],
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-02T00:00:00Z',
      created_by: 'user-1',
    });
  });

  it('throws when the update fails', async () => {
    mockSupabase.from.mockReturnValue({
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: { message: 'Row not found' } }),
          }),
        }),
      }),
    });

    await expect(
      updateFormSchema('missing-id', { name: 'X', version: 1, steps: [] })
    ).rejects.toThrow('Row not found');
  });
});
