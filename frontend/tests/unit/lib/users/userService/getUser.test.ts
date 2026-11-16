// Unit tests for userService.getUser

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getUser } from '@/lib/users/userService';

const mockSupabase = {
  from: vi.fn(),
  auth: { admin: { createUser: vi.fn(), deleteUser: vi.fn() } },
};

vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn() }));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

describe('getUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return user by id', async () => {
    const mockUser = {
      id: '1',
      email: 'dev@qp.local',
      role: 'developer',
      company_name: 'QP Technologies',
      is_active: true,
      created_at: '2026-09-15T00:00:00Z',
      updated_at: '2026-09-15T00:00:00Z',
    };

    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: mockUser, error: null }),
        }),
      }),
    });

    const result = await getUser('1');

    expect(result).toEqual(mockUser);
    expect(mockSupabase.from).toHaveBeenCalledWith('profiles');
  });

  it('should return null when user not found', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: null, error: { code: 'PGRST116' } }),
        }),
      }),
    });

    const result = await getUser('nonexistent');

    expect(result).toBeNull();
  });

  it('should throw error when the query fails for a reason other than not-found', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: null, error: { message: 'Connection lost' } }),
        }),
      }),
    });

    await expect(getUser('1')).rejects.toThrow('Failed to get user: Connection lost');
  });
});
