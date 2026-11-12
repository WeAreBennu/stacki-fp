// Unit tests for userService.createUser

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createUser } from '@/lib/users/userService';
import type { CreateUserInput } from '@/lib/users/types';

const mockSupabase = {
  from: vi.fn(),
  auth: { admin: { createUser: vi.fn(), deleteUser: vi.fn() } },
};

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

describe('createUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create user with auth and profile', async () => {
    const input: CreateUserInput = {
      email: 'newuser@example.com',
      password: 'Password123!',
      role: 'admin',
      company_name: 'New Company',
    };

    const mockProfile = {
      id: 'new-user-id',
      email: 'newuser@example.com',
      role: 'admin',
      company_name: 'New Company',
      is_active: true,
      created_at: '2026-09-15T00:00:00Z',
      updated_at: '2026-09-15T00:00:00Z',
    };

    mockSupabase.auth.admin.createUser.mockResolvedValue({
      data: { user: { id: 'new-user-id' } },
      error: null,
    });

    mockSupabase.from.mockReturnValue({
      insert: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: mockProfile, error: null }),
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

  it('never sets a password for a client, even if one is passed in', async () => {
    mockSupabase.auth.admin.createUser.mockResolvedValue({ data: { user: { id: 'c1' } }, error: null });
    mockSupabase.from.mockReturnValue({
      insert: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: { id: 'c1' }, error: null }) }),
      }),
    });

    await createUser({ email: 'c@example.com', password: 'Password123!', role: 'client' });

    expect(mockSupabase.auth.admin.createUser).toHaveBeenCalledWith({ email: 'c@example.com', email_confirm: true });
  });

  it('should throw error when auth user creation fails', async () => {
    const input: CreateUserInput = {
      email: 'newuser@example.com',
      role: 'client',
    };

    mockSupabase.auth.admin.createUser.mockResolvedValue({
      data: { user: null },
      error: { message: 'Email already exists' },
    });

    await expect(createUser(input)).rejects.toThrow('Failed to create auth user: Email already exists');
  });

  it('should throw a generic message when auth creation fails without an error', async () => {
    const input: CreateUserInput = {
      email: 'newuser@example.com',
      role: 'client',
    };

    mockSupabase.auth.admin.createUser.mockResolvedValue({ data: { user: null }, error: null });

    await expect(createUser(input)).rejects.toThrow('Failed to create auth user: Unknown error');
  });

  it('should throw error when profile insert fails', async () => {
    const input: CreateUserInput = {
      email: 'newuser@example.com',
      role: 'client',
    };

    mockSupabase.auth.admin.createUser.mockResolvedValue({
      data: { user: { id: 'new-user-id' } },
      error: null,
    });

    mockSupabase.from.mockReturnValue({
      insert: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: null, error: { message: 'Duplicate email' } }),
        }),
      }),
    });

    await expect(createUser(input)).rejects.toThrow('Failed to create profile: Duplicate email');
  });
});
