// Unit tests for userService.listUsers

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { listUsers, USER_WITH_COMPANY } from '@/lib/users/userService';

const mockSupabase = {
  from: vi.fn(),
  auth: { admin: { createUser: vi.fn(), deleteUser: vi.fn() } },
};

vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn() }));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

describe('listUsers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return all users', async () => {
    const mockUsers = [
      {
        id: '1',
        email: 'dev@qp.local',
        role: 'developer',
        company_id: null,
        is_active: true,
        created_at: '2026-09-15T00:00:00Z',
        updated_at: '2026-09-15T00:00:00Z',
      },
      {
        id: '2',
        email: 'client@example.com',
        role: 'client',
        company_id: null,
        is_active: true,
        created_at: '2026-09-15T00:00:00Z',
        updated_at: '2026-09-15T00:00:00Z',
      },
    ];

    const selectSpy = vi.fn().mockReturnValue({
      order: vi.fn().mockResolvedValue({ data: mockUsers, error: null }),
    });
    mockSupabase.from.mockReturnValue({ select: selectSpy });

    const result = await listUsers();

    expect(result).toEqual(mockUsers);
    expect(mockSupabase.from).toHaveBeenCalledWith('profiles');
    expect(selectSpy).toHaveBeenCalledWith(USER_WITH_COMPANY);
  });

  it('names the company FK explicitly, since companies.main_contact_id also references profiles (#199)', () => {
    expect(USER_WITH_COMPANY).toContain('companies!profiles_company_id_fkey');
  });

  it('should throw error when database query fails', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({ data: null, error: { message: 'Database error' } }),
      }),
    });

    await expect(listUsers()).rejects.toThrow('Failed to list users: Database error');
  });
});
