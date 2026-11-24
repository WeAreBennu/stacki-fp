import { describe, it, expect, vi, beforeEach } from 'vitest';

const { createAuditLogEntry, ownPasswordDeps } = vi.hoisted(() => ({
  createAuditLogEntry: vi.fn(),
  ownPasswordDeps: { probePassword: vi.fn(), setPassword: vi.fn() },
}));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry }));
vi.mock('@/lib/users/ownPassword', () => ({ ownPasswordDeps }));

import {
  changePassword,
  changePasswordDeps,
  CURRENT_CHECK_FAILED_MESSAGE,
  WRONG_CURRENT_PASSWORD_MESSAGE,
  type ChangePasswordDeps,
} from '@/lib/users/changePassword';
import { SAME_PASSWORD_MESSAGE } from '@/lib/validation/newPassword';

const input = { userId: 'u1', email: 'pat@example.com', accessToken: 'token', currentPassword: 'Old-Pass-Word1', newPassword: 'Brand-New-Pass1' };

function deps(overrides: Partial<ChangePasswordDeps> = {}): ChangePasswordDeps {
  return {
    probePassword: vi.fn().mockResolvedValue('matches'),
    setPassword: vi.fn().mockResolvedValue('ok'),
    audit: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('changePassword', () => {
  it('checks the current password, sets the new one with the session and audits it', async () => {
    const d = deps();
    expect(await changePassword(input, d)).toEqual({ ok: true });
    expect(d.probePassword).toHaveBeenCalledWith('pat@example.com', 'Old-Pass-Word1');
    expect(d.setPassword).toHaveBeenCalledWith('token', 'Brand-New-Pass1');
    expect(d.audit).toHaveBeenCalledWith('u1');
  });

  it.each([
    ['a wrong current password', 'differs', WRONG_CURRENT_PASSWORD_MESSAGE],
    ['a check that could not run', 'unknown', CURRENT_CHECK_FAILED_MESSAGE],
  ] as const)('refuses %s without changing anything', async (_label, probe, message) => {
    const d = deps({ probePassword: vi.fn().mockResolvedValue(probe) });
    expect(await changePassword(input, d)).toEqual({ ok: false, details: { current_password: message } });
    expect(d.setPassword).not.toHaveBeenCalled();
    expect(d.audit).not.toHaveBeenCalled();
  });

  it('refuses when GoTrue says the new password is the current one', async () => {
    const d = deps({ setPassword: vi.fn().mockResolvedValue('same') });
    expect(await changePassword(input, d)).toEqual({ ok: false, details: { new_password: SAME_PASSWORD_MESSAGE } });
    expect(d.audit).not.toHaveBeenCalled();
  });
});

describe('changePasswordDeps', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reuses the probe and the own-session password update of the forced change', () => {
    expect(changePasswordDeps.probePassword).toBe(ownPasswordDeps.probePassword);
    expect(changePasswordDeps.setPassword).toBe(ownPasswordDeps.setPassword);
  });

  it('audits a voluntary password change on the user', async () => {
    await changePasswordDeps.audit('u1');
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'u1',
      action: 'UPDATE',
      resource_type: 'user',
      resource_id: 'u1',
      old_data: null,
      new_data: { password_changed: true },
    });
  });
});
