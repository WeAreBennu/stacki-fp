// Unit tests for userService.deleteUser

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { deleteUser } from '@/lib/users/userService';

const mockSupabase = {
  from: vi.fn(),
  auth: { admin: { createUser: vi.fn(), deleteUser: vi.fn() } },
};

vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn() }));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

describe('deleteUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should delete profile and auth user', async () => {
    mockSupabase.from.mockReturnValue({
      delete: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ data: null, error: null }),
      }),
    });

    mockSupabase.auth.admin.deleteUser.mockResolvedValue({ data: {}, error: null });

    await deleteUser('1');

    expect(mockSupabase.from).toHaveBeenCalledWith('profiles');
    expect(mockSupabase.auth.admin.deleteUser).toHaveBeenCalledWith('1');
  });

  it('should throw error when profile deletion fails', async () => {
    mockSupabase.from.mockReturnValue({
      delete: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ data: null, error: { message: 'Profile not found' } }),
      }),
    });

    await expect(deleteUser('1')).rejects.toThrow('Failed to delete profile: Profile not found');
  });

  it('should throw error when auth user deletion fails', async () => {
    mockSupabase.from.mockReturnValue({
      delete: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ data: null, error: null }),
      }),
    });

    mockSupabase.auth.admin.deleteUser.mockResolvedValue({
      data: null,
      error: { message: 'Auth service unavailable' },
    });

    await expect(deleteUser('1')).rejects.toThrow('Failed to delete auth user: Auth service unavailable');
  });
});
