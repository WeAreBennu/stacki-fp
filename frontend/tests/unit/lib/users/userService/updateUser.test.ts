// Unit tests for userService.updateUser and deactivateUser: both go through
// editUser (tested in ../editUser.test.ts) with the Supabase deps.

import { describe, it, expect, beforeEach, vi } from 'vitest';

const { editUser, editUserDeps, client } = vi.hoisted(() => ({
  editUser: vi.fn(),
  editUserDeps: vi.fn(() => 'deps'),
  client: { from: vi.fn() },
}));
vi.mock('@/lib/users/editUser', () => ({ editUser }));
vi.mock('@/lib/users/editUserDeps', () => ({ editUserDeps }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => client }));

import { updateUser, deactivateUser } from '@/lib/users/userService';

const saved = { ok: true, user: { id: '1' } };

describe('updateUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    editUser.mockResolvedValue(saved);
  });

  it('edits the user as the given admin, on the service-role client', async () => {
    expect(await updateUser('1', { first_name: 'Ada' }, 'admin1')).toBe(saved);
    expect(editUserDeps).toHaveBeenCalledWith(client);
    expect(editUser).toHaveBeenCalledWith({ userId: '1', actorId: 'admin1', input: { first_name: 'Ada' } }, 'deps');
  });
});

describe('deactivateUser', () => {
  it('sets is_active to false, as the given admin', async () => {
    editUser.mockResolvedValue(saved);
    expect(await deactivateUser('1', 'admin1')).toBe(saved);
    expect(editUser).toHaveBeenCalledWith({ userId: '1', actorId: 'admin1', input: { is_active: false } }, 'deps');
  });
});
