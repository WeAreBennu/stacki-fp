// Unit tests for userService.createUser

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createUser } from '@/lib/users/userService';
import type { CreateUserInput } from '@/lib/users/types';

const mockSupabase = {
  from: vi.fn(),
  auth: { admin: { createUser: vi.fn(), inviteUserByEmail: vi.fn(), deleteUser: vi.fn() } },
};

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

const OPTIONS = { inviteRedirectTo: 'http://localhost:4321/auth/confirm' };

function profileInsertResolves(result: { data: unknown; error: unknown }) {
  const insert = vi.fn().mockReturnValue({
    select: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue(result) }),
  });
  mockSupabase.from.mockReturnValue({ insert });
  return insert;
}

describe('createUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates staff with the chosen password, confirmed, and sends no invite', async () => {
    const input: CreateUserInput = {
      email: 'newuser@example.com',
      password: 'Password123!',
      role: 'admin',
      company_name: 'New Company',
    };
    const mockProfile = { id: 'new-user-id', email: input.email, role: 'admin', company_name: 'New Company', is_active: true };
    mockSupabase.auth.admin.createUser.mockResolvedValue({ data: { user: { id: 'new-user-id' } }, error: null });
    const insert = profileInsertResolves({ data: mockProfile, error: null });

    const result = await createUser(input, OPTIONS);

    expect(result).toEqual(mockProfile);
    expect(mockSupabase.auth.admin.createUser).toHaveBeenCalledWith({
      email: input.email,
      password: input.password,
      email_confirm: true,
    });
    expect(mockSupabase.auth.admin.inviteUserByEmail).not.toHaveBeenCalled();
    expect(insert).toHaveBeenCalledWith({
      id: 'new-user-id',
      email: input.email,
      role: 'admin',
      company_name: 'New Company',
      is_active: true,
    });
  });

  it('creates staff without a password key when none is given', async () => {
    mockSupabase.auth.admin.createUser.mockResolvedValue({ data: { user: { id: 'd1' } }, error: null });
    profileInsertResolves({ data: { id: 'd1' }, error: null });

    await createUser({ email: 'd@example.com', role: 'developer' }, OPTIONS);

    expect(mockSupabase.auth.admin.createUser).toHaveBeenCalledWith({ email: 'd@example.com', email_confirm: true });
  });

  it('invites a client by email with the confirm redirect, then adds the client profile', async () => {
    mockSupabase.auth.admin.inviteUserByEmail.mockResolvedValue({ data: { user: { id: 'c1' } }, error: null });
    const insert = profileInsertResolves({ data: { id: 'c1' }, error: null });

    await createUser({ email: 'c@example.com', password: 'Password123!', role: 'client' }, OPTIONS);

    expect(mockSupabase.auth.admin.inviteUserByEmail).toHaveBeenCalledWith('c@example.com', {
      redirectTo: 'http://localhost:4321/auth/confirm',
    });
    expect(mockSupabase.auth.admin.createUser).not.toHaveBeenCalled();
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1', role: 'client', company_name: null }));
  });

  it('throws when the invite fails', async () => {
    mockSupabase.auth.admin.inviteUserByEmail.mockResolvedValue({
      data: { user: null },
      error: { message: 'Email already exists' },
    });

    await expect(createUser({ email: 'c@example.com', role: 'client' }, OPTIONS)).rejects.toThrow(
      'Failed to create auth user: Email already exists'
    );
    expect(mockSupabase.from).not.toHaveBeenCalled();
  });

  it('throws a generic message when auth creation fails without an error', async () => {
    mockSupabase.auth.admin.inviteUserByEmail.mockResolvedValue({ data: { user: null }, error: null });

    await expect(createUser({ email: 'c@example.com', role: 'client' }, OPTIONS)).rejects.toThrow(
      'Failed to create auth user: Unknown error'
    );
  });

  it('deletes the new auth user when the profile insert fails, so nothing is orphaned', async () => {
    mockSupabase.auth.admin.inviteUserByEmail.mockResolvedValue({ data: { user: { id: 'new-user-id' } }, error: null });
    mockSupabase.auth.admin.deleteUser.mockResolvedValue({ data: {}, error: null });
    profileInsertResolves({ data: null, error: { message: 'Duplicate email' } });

    await expect(createUser({ email: 'c@example.com', role: 'client' }, OPTIONS)).rejects.toThrow(
      /^Failed to create profile: Duplicate email$/
    );
    expect(mockSupabase.auth.admin.deleteUser).toHaveBeenCalledWith('new-user-id');
  });

  it('says so when the rollback itself fails', async () => {
    mockSupabase.auth.admin.createUser.mockResolvedValue({ data: { user: { id: 'staff-id' } }, error: null });
    mockSupabase.auth.admin.deleteUser.mockResolvedValue({ data: null, error: { message: 'auth down' } });
    profileInsertResolves({ data: null, error: { message: 'Duplicate email' } });

    await expect(
      createUser({ email: 's@example.com', password: 'Password123!', role: 'admin' }, OPTIONS)
    ).rejects.toThrow('Failed to create profile: Duplicate email (and the auth user could not be removed: auth down)');
    expect(mockSupabase.auth.admin.deleteUser).toHaveBeenCalledWith('staff-id');
  });
});
