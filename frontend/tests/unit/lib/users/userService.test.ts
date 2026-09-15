// Unit tests for user service
// Part of Milestone 2: Admin & Permissions
// TDD: Red-Green-Refactor

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { listUsers, getUser, createUser, updateUser, deactivateUser, deleteUser } from '@/lib/users/userService';
import type { CreateUserInput, UpdateUserInput } from '@/lib/users/types';

// Mock Supabase client
const mockSupabase = {
  from: vi.fn(),
  auth: {
    admin: {
      createUser: vi.fn(),
      deleteUser: vi.fn(),
    },
  },
};

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

describe('userService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listUsers', () => {
    it('should return all users', async () => {
      const mockUsers = [
        {
          id: '1',
          email: 'dev@qp.local',
          role: 'developer',
          company_name: 'QP Technologies',
          is_active: true,
          created_at: '2026-09-15T00:00:00Z',
          updated_at: '2026-09-15T00:00:00Z',
        },
        {
          id: '2',
          email: 'client@example.com',
          role: 'client',
          company_name: 'Example Corp',
          is_active: true,
          created_at: '2026-09-15T00:00:00Z',
          updated_at: '2026-09-15T00:00:00Z',
        },
      ];

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({
            data: mockUsers,
            error: null,
          }),
        }),
      });

      const result = await listUsers();

      expect(result).toEqual(mockUsers);
      expect(mockSupabase.from).toHaveBeenCalledWith('profiles');
    });

    it('should throw error when database query fails', async () => {
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({
            data: null,
            error: { message: 'Database error' },
          }),
        }),
      });

      await expect(listUsers()).rejects.toThrow('Failed to list users: Database error');
    });
  });

  describe('getUser', () => {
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
            single: vi.fn().mockResolvedValue({
              data: mockUser,
              error: null,
            }),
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
            single: vi.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' },
            }),
          }),
        }),
      });

      const result = await getUser('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('createUser', () => {
    it('should create user with auth and profile', async () => {
      const input: CreateUserInput = {
        email: 'newuser@example.com',
        password: 'Password123!',
        role: 'client',
        company_name: 'New Company',
      };

      const mockAuthUser = {
        user: { id: 'new-user-id' },
      };

      const mockProfile = {
        id: 'new-user-id',
        email: 'newuser@example.com',
        role: 'client',
        company_name: 'New Company',
        is_active: true,
        created_at: '2026-09-15T00:00:00Z',
        updated_at: '2026-09-15T00:00:00Z',
      };

      mockSupabase.auth.admin.createUser.mockResolvedValue({
        data: mockAuthUser,
        error: null,
      });

      mockSupabase.from.mockReturnValue({
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: mockProfile,
              error: null,
            }),
          }),
        }),
      });

      const result = await createUser(input);

      expect(result).toEqual(mockProfile);
      expect(mockSupabase.auth.admin.createUser).toHaveBeenCalledWith({
        email: input.email,
        password: input.password,
        email_confirm: true,
      });
    });

    it('should throw error when auth user creation fails', async () => {
      const input: CreateUserInput = {
        email: 'newuser@example.com',
        password: 'Password123!',
        role: 'client',
      };

      mockSupabase.auth.admin.createUser.mockResolvedValue({
        data: { user: null },
        error: { message: 'Email already exists' },
      });

      await expect(createUser(input)).rejects.toThrow('Failed to create auth user: Email already exists');
    });
  });

  describe('updateUser', () => {
    it('should update user profile', async () => {
      const input: UpdateUserInput = {
        company_name: 'Updated Company',
        role: 'admin',
      };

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
              single: vi.fn().mockResolvedValue({
                data: mockUpdatedUser,
                error: null,
              }),
            }),
          }),
        }),
      });

      const result = await updateUser('1', input);

      expect(result).toEqual(mockUpdatedUser);
      expect(mockSupabase.from).toHaveBeenCalledWith('profiles');
    });
  });

  describe('deactivateUser', () => {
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
              single: vi.fn().mockResolvedValue({
                data: mockDeactivatedUser,
                error: null,
              }),
            }),
          }),
        }),
      });

      const result = await deactivateUser('1');

      expect(result.is_active).toBe(false);
    });
  });

  describe('deleteUser', () => {
    it('should delete profile and auth user', async () => {
      mockSupabase.from.mockReturnValue({
        delete: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({
            data: null,
            error: null,
          }),
        }),
      });

      mockSupabase.auth.admin.deleteUser.mockResolvedValue({
        data: {},
        error: null,
      });

      await deleteUser('1');

      expect(mockSupabase.from).toHaveBeenCalledWith('profiles');
      expect(mockSupabase.auth.admin.deleteUser).toHaveBeenCalledWith('1');
    });

    it('should throw error when profile deletion fails', async () => {
      mockSupabase.from.mockReturnValue({
        delete: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({
            data: null,
            error: { message: 'Profile not found' },
          }),
        }),
      });

      await expect(deleteUser('1')).rejects.toThrow('Failed to delete profile: Profile not found');
    });
  });
});
