// Unit tests for userService.createUser and resetUserPassword

import { describe, it, expect, beforeEach, vi } from 'vitest';

const { createAuditLogEntry } = vi.hoisted(() => ({ createAuditLogEntry: vi.fn() }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry }));

const mockSupabase = {
  from: vi.fn(),
  rpc: vi.fn(),
  auth: { admin: { createUser: vi.fn(), inviteUserByEmail: vi.fn(), deleteUser: vi.fn(), updateUserById: vi.fn() } },
};

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

import { createUser, resetUserPassword } from '@/lib/users/userService';
import type { CreateUserInput } from '@/lib/users/types';

const REDIRECT = 'http://localhost:4321/auth/confirm';
const PASSWORD_MODE = { mode: 'password' as const, inviteRedirectTo: REDIRECT, actorId: 'admin-1' };
const EMAIL_LINK_MODE = { mode: 'email_link' as const, inviteRedirectTo: REDIRECT, actorId: 'admin-1' };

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

  it.each([PASSWORD_MODE, EMAIL_LINK_MODE])('creates staff with the chosen password, confirmed, no email, flagged to change it (%o)', async (options) => {
    const input: CreateUserInput = {
      email: 'newuser@example.com',
      password: 'Password123!',
      role: 'admin',
      company_id: 'co-1',
    };
    const mockProfile = { id: 'new-user-id', email: input.email, role: 'admin', company_id: 'co-1', is_active: true };
    mockSupabase.auth.admin.createUser.mockResolvedValue({ data: { user: { id: 'new-user-id' } }, error: null });
    const insert = profileInsertResolves({ data: mockProfile, error: null });

    const result = await createUser(input, options);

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
      company_id: 'co-1',
      is_active: true,
      must_change_password: true,
    });
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'admin-1',
      action: 'INSERT',
      resource_type: 'user',
      resource_id: 'new-user-id',
      old_data: null,
      new_data: { email: input.email, role: 'admin', company_id: 'co-1' },
    });
  });

  it('creates staff without a password key (and no flag) when none is given', async () => {
    mockSupabase.auth.admin.createUser.mockResolvedValue({ data: { user: { id: 'd1' } }, error: null });
    const insert = profileInsertResolves({ data: { id: 'd1' }, error: null });

    await createUser({ email: 'd@example.com', role: 'developer' }, PASSWORD_MODE);

    expect(mockSupabase.auth.admin.createUser).toHaveBeenCalledWith({ email: 'd@example.com', email_confirm: true });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ must_change_password: false }));
  });

  it('in password mode creates a client with a temporary password, no email, flagged to change it', async () => {
    mockSupabase.auth.admin.createUser.mockResolvedValue({ data: { user: { id: 'c1' } }, error: null });
    const insert = profileInsertResolves({ data: { id: 'c1' }, error: null });

    await createUser({ email: 'c@example.com', password: 'Password123!', role: 'client' }, PASSWORD_MODE);

    expect(mockSupabase.auth.admin.createUser).toHaveBeenCalledWith({
      email: 'c@example.com',
      password: 'Password123!',
      email_confirm: true,
    });
    expect(mockSupabase.auth.admin.inviteUserByEmail).not.toHaveBeenCalled();
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ role: 'client', must_change_password: true }));
  });

  it('in email_link mode invites a client by email with the confirm redirect, never with a password', async () => {
    mockSupabase.auth.admin.inviteUserByEmail.mockResolvedValue({ data: { user: { id: 'c1' } }, error: null });
    const insert = profileInsertResolves({ data: { id: 'c1' }, error: null });

    await createUser({ email: 'c@example.com', password: 'Password123!', role: 'client' }, EMAIL_LINK_MODE);

    expect(mockSupabase.auth.admin.inviteUserByEmail).toHaveBeenCalledWith('c@example.com', { redirectTo: REDIRECT });
    expect(mockSupabase.auth.admin.createUser).not.toHaveBeenCalled();
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'c1', role: 'client', company_id: null, must_change_password: false })
    );
  });

  it('throws when the invite fails', async () => {
    mockSupabase.auth.admin.inviteUserByEmail.mockResolvedValue({
      data: { user: null },
      error: { message: 'Email already exists' },
    });

    await expect(createUser({ email: 'c@example.com', role: 'client' }, EMAIL_LINK_MODE)).rejects.toThrow(
      'Failed to create auth user: Email already exists'
    );
    expect(mockSupabase.from).not.toHaveBeenCalled();
  });

  it('throws a generic message when auth creation fails without an error', async () => {
    mockSupabase.auth.admin.inviteUserByEmail.mockResolvedValue({ data: { user: null }, error: null });

    await expect(createUser({ email: 'c@example.com', role: 'client' }, EMAIL_LINK_MODE)).rejects.toThrow(
      'Failed to create auth user: Unknown error'
    );
  });

  it('deletes the new auth user when the profile insert fails, so nothing is orphaned', async () => {
    mockSupabase.auth.admin.inviteUserByEmail.mockResolvedValue({ data: { user: { id: 'new-user-id' } }, error: null });
    mockSupabase.auth.admin.deleteUser.mockResolvedValue({ data: {}, error: null });
    profileInsertResolves({ data: null, error: { message: 'Duplicate email' } });

    await expect(createUser({ email: 'c@example.com', role: 'client' }, EMAIL_LINK_MODE)).rejects.toThrow(
      /^Failed to create profile: Duplicate email$/
    );
    expect(mockSupabase.auth.admin.deleteUser).toHaveBeenCalledWith('new-user-id');
  });

  it('says so when the rollback itself fails', async () => {
    mockSupabase.auth.admin.createUser.mockResolvedValue({ data: { user: { id: 'staff-id' } }, error: null });
    mockSupabase.auth.admin.deleteUser.mockResolvedValue({ data: null, error: { message: 'auth down' } });
    profileInsertResolves({ data: null, error: { message: 'Duplicate email' } });

    await expect(
      createUser({ email: 's@example.com', password: 'Password123!', role: 'admin' }, PASSWORD_MODE)
    ).rejects.toThrow('Failed to create profile: Duplicate email (and the auth user could not be removed: auth down)');
    expect(mockSupabase.auth.admin.deleteUser).toHaveBeenCalledWith('staff-id');
  });
});

describe('resetUserPassword', () => {
  const update = vi.fn();
  const eq = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockSupabase.from.mockReturnValue({ update });
    update.mockReturnValue({ eq });
  });

  it('sets the password, signs the user out everywhere, flags a forced change and audits it without the password', async () => {
    mockSupabase.auth.admin.updateUserById.mockResolvedValue({ data: {}, error: null });
    mockSupabase.rpc.mockResolvedValue({ data: 2, error: null });
    eq.mockResolvedValue({ error: null });

    await resetUserPassword({ userId: 'u1', password: 'Password123!', actorId: 'admin-1' });

    expect(mockSupabase.auth.admin.updateUserById).toHaveBeenCalledWith('u1', { password: 'Password123!' });
    expect(mockSupabase.rpc).toHaveBeenCalledWith('revoke_user_sessions', { target_user_id: 'u1' });
    expect(update).toHaveBeenCalledWith({ must_change_password: true });
    expect(eq).toHaveBeenCalledWith('id', 'u1');
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'admin-1',
      action: 'UPDATE',
      resource_type: 'user',
      resource_id: 'u1',
      old_data: null,
      new_data: { password_reset: true, must_change_password: true },
    });
    expect(JSON.stringify(createAuditLogEntry.mock.calls)).not.toContain('Password123!');
  });

  it('throws and changes nothing else when the password cannot be set', async () => {
    mockSupabase.auth.admin.updateUserById.mockResolvedValue({ data: null, error: { message: 'weak' } });

    await expect(resetUserPassword({ userId: 'u1', password: 'x', actorId: 'a' })).rejects.toThrow('Failed to set password: weak');
    expect(update).not.toHaveBeenCalled();
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it('throws, and flags nothing, when the sessions cannot be revoked', async () => {
    mockSupabase.auth.admin.updateUserById.mockResolvedValue({ data: {}, error: null });
    mockSupabase.rpc.mockResolvedValue({ data: null, error: { message: 'permission denied' } });

    await expect(resetUserPassword({ userId: 'u1', password: 'x', actorId: 'a' })).rejects.toThrow(
      "Failed to sign out the user's sessions: permission denied"
    );
    expect(update).not.toHaveBeenCalled();
  });

  it('throws when the flag cannot be set', async () => {
    mockSupabase.auth.admin.updateUserById.mockResolvedValue({ data: {}, error: null });
    mockSupabase.rpc.mockResolvedValue({ data: 0, error: null });
    eq.mockResolvedValue({ error: { message: 'db down' } });

    await expect(resetUserPassword({ userId: 'u1', password: 'x', actorId: 'a' })).rejects.toThrow(
      'Failed to flag password change: db down'
    );
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });
});
