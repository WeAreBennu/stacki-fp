// Unit tests for formService.submitForm

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { submitForm } from '@/lib/forms/formService';

const mockSupabase = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

describe('submitForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('inserts the submission and clears the draft atomically via a single RPC call', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: 'new-submission-id', error: null });

    const result = await submitForm({
      form_id: 'form-schema-1',
      user_id: 'user-1',
      data: { step1: { name: 'Ada' } },
    });

    expect(result).toBe('new-submission-id');
    expect(mockSupabase.rpc).toHaveBeenCalledWith('submit_form_and_clear_draft', {
      p_form_schema_id: 'form-schema-1',
      p_user_id: 'user-1',
      p_form_data: { step1: { name: 'Ada' } },
      p_itar_controlled: false,
    });
    // The old two-step path (insert then separate delete) is gone -
    // nothing should touch the tables directly from this function anymore.
    expect(mockSupabase.from).not.toHaveBeenCalled();
  });

  it('marks the submission ITAR controlled when asked', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: 'id', error: null });
    await submitForm({ form_id: 'f', user_id: 'u', data: {}, itar_controlled: true });
    expect(mockSupabase.rpc.mock.calls[0][1].p_itar_controlled).toBe(true);
  });

  it('throws when the RPC call fails, without a partial submission left behind', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: null,
      error: { message: 'insert or update violates foreign key constraint' },
    });

    await expect(
      submitForm({ form_id: 'form-schema-1', user_id: 'user-1', data: {} })
    ).rejects.toThrow('insert or update violates foreign key constraint');
  });
});
