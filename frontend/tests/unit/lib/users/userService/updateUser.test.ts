// Unit tests for userService.updateUser and deactivateUser

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { updateUser, deactivateUser } from '@/lib/users/userService';
import type { UpdateUserInput } from '@/lib/users/types';

const mockSupabase = {
  from: vi.fn(),
  auth: { admin: { createUser: vi.fn(), deleteUser: vi.fn() } },
};

vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn() }));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

describe('updateUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should update user profile', async () => {
    const input: UpdateUserInput = { company_name: 'Updated Company', role: 'admin' };
    const mockUpdatedUser = {
      id: '1',
      email: 'user@example.com',
      role: 'admin',
      company_name: 'Updated Company',
      is_active: true,
      created_at: '2026-09-15T00:00:00Z',
      updated_at: '2026-09-15T00:00:00Z',
    };

    mockSupabase.from.mockReturnValue({
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: mockUpdatedUser, error: null }),
          }),
        }),
      }),
    });

    const result = await updateUser('1', input);

    expect(result).toEqual(mockUpdatedUser);
    expect(mockSupabase.from).toHaveBeenCalledWith('profiles');
  });

  it('should throw error when the update fails', async () => {
    mockSupabase.from.mockReturnValue({
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: { message: 'Row not found' } }),
          }),
        }),
      }),
    });

    await expect(updateUser('1', { role: 'admin' })).rejects.toThrow('Failed to update user: Row not found');
  });
});

describe('deactivateUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should set is_active to false', async () => {
    const mockDeactivatedUser = {
      id: '1',
      email: 'user@example.com',
      role: 'client',
      company_name: 'Company',
      is_active: false,
      created_at: '2026-09-15T00:00:00Z',
      updated_at: '2026-09-15T00:00:00Z',
    };

    mockSupabase.from.mockReturnValue({
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: mockDeactivatedUser, error: null }),
          }),
        }),
      }),
    });

    const result = await deactivateUser('1');

    expect(result.is_active).toBe(false);
  });
});
