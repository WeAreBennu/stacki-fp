import { describe, it, expect, vi, beforeEach } from 'vitest';

const { eq, update, from, createAuditLogEntry } = vi.hoisted(() => {
  const eq = vi.fn();
  const update = vi.fn(() => ({ eq }));
  return { eq, update, from: vi.fn(() => ({ update })), createAuditLogEntry: vi.fn() };
});
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ from }) }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry }));

import { requirePasswordChange } from '@/lib/users/requirePasswordChange';

describe('requirePasswordChange', () => {
  beforeEach(() => vi.clearAllMocks());

  it('sets must_change_password on the profile and audits the reset', async () => {
    eq.mockResolvedValue({ error: null });
    await requirePasswordChange('u1');
    expect(from).toHaveBeenCalledWith('profiles');
    expect(update).toHaveBeenCalledWith({ must_change_password: true });
    expect(eq).toHaveBeenCalledWith('id', 'u1');
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'u1',
      action: 'UPDATE',
      resource_type: 'user',
      resource_id: 'u1',
      old_data: null,
      new_data: { must_change_password: true, password_reset_link_used: true },
    });
  });

  it('throws and audits nothing when the update fails', async () => {
    eq.mockResolvedValue({ error: { message: 'down' } });
    await expect(requirePasswordChange('u1')).rejects.toThrow('Failed to set must_change_password: down');
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });
});
