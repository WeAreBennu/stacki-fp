import { describe, it, expect, vi, beforeEach } from 'vitest';

const { probe, createClient, updateUserById, eq, update, from, createAuditLogEntry } = vi.hoisted(() => {
  const probe = { auth: { signInWithPassword: vi.fn(), signOut: vi.fn() } };
  const eq = vi.fn();
  const update = vi.fn(() => ({ eq }));
  return {
    probe,
    createClient: vi.fn(() => probe),
    updateUserById: vi.fn(),
    eq,
    update,
    from: vi.fn(() => ({ update })),
    createAuditLogEntry: vi.fn(),
  };
});
vi.mock('@supabase/supabase-js', () => ({ createClient }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ from, auth: { admin: { updateUserById } } }) }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry }));

import {
  changeOwnPassword,
  ownPasswordDeps,
  passwordStep,
  PASSWORD_NOT_EXPECTED_MESSAGE,
  SAME_PASSWORD_MESSAGE,
} from '@/lib/users/ownPassword';

const STRONG = 'Brand-New-Pass1';

describe('passwordStep', () => {
  it('needs nothing when no admin set a password', () => {
    expect(passwordStep(false, undefined)).toEqual({ ok: true, password: null });
  });

  it('refuses a password nobody asked for', () => {
    expect(passwordStep(false, STRONG)).toEqual({ ok: false, message: PASSWORD_NOT_EXPECTED_MESSAGE });
  });

  it('requires a strong password after an admin set one', () => {
    expect(passwordStep(true, STRONG)).toEqual({ ok: true, password: STRONG });
    expect(passwordStep(true, undefined)).toEqual({ ok: false, message: 'Password must be at least 12 characters' });
    expect(passwordStep(true, 'alllowercase-123')).toEqual({ ok: false, message: 'Password must contain at least one uppercase letter' });
  });
});

describe('changeOwnPassword', () => {
  const deps = () => ({
    passwordWorks: vi.fn().mockResolvedValue(false),
    setPassword: vi.fn().mockResolvedValue(undefined),
    clearMustChange: vi.fn().mockResolvedValue(undefined),
    audit: vi.fn().mockResolvedValue(undefined),
  });
  const input = { userId: 'u1', email: 'c@example.com', password: STRONG };

  it('sets the password, clears the flag and audits it', async () => {
    const d = deps();
    expect(await changeOwnPassword(input, d)).toEqual({ ok: true });
    expect(d.passwordWorks).toHaveBeenCalledWith('c@example.com', STRONG);
    expect(d.setPassword).toHaveBeenCalledWith('u1', STRONG);
    expect(d.clearMustChange).toHaveBeenCalledWith('u1');
    expect(d.audit).toHaveBeenCalledWith('u1');
  });

  it('refuses the temporary password and changes nothing', async () => {
    const d = deps();
    d.passwordWorks.mockResolvedValue(true);
    expect(await changeOwnPassword(input, d)).toEqual({ ok: false, message: SAME_PASSWORD_MESSAGE });
    expect(d.setPassword).not.toHaveBeenCalled();
    expect(d.clearMustChange).not.toHaveBeenCalled();
  });
});

describe('ownPasswordDeps (I/O)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('passwordWorks: true when a probe sign-in succeeds, and signs that probe out locally', async () => {
    probe.auth.signInWithPassword.mockResolvedValue({ data: { session: { access_token: 't' } }, error: null });
    expect(await ownPasswordDeps.passwordWorks('c@example.com', STRONG)).toBe(true);
    expect(createClient).toHaveBeenCalledWith(import.meta.env.PUBLIC_SUPABASE_URL, import.meta.env.PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    expect(probe.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('passwordWorks: false when the probe sign-in fails', async () => {
    probe.auth.signInWithPassword.mockResolvedValue({ data: { session: null }, error: { message: 'Invalid login credentials' } });
    expect(await ownPasswordDeps.passwordWorks('c@example.com', STRONG)).toBe(false);
    expect(probe.auth.signOut).not.toHaveBeenCalled();
  });

  it('passwordWorks: false when no session comes back', async () => {
    probe.auth.signInWithPassword.mockResolvedValue({ data: { session: null }, error: null });
    expect(await ownPasswordDeps.passwordWorks('c@example.com', STRONG)).toBe(false);
  });

  it('setPassword uses the admin API and throws on failure', async () => {
    updateUserById.mockResolvedValueOnce({ error: null });
    await ownPasswordDeps.setPassword('u1', STRONG);
    expect(updateUserById).toHaveBeenCalledWith('u1', { password: STRONG });

    updateUserById.mockResolvedValueOnce({ error: { message: 'weak' } });
    await expect(ownPasswordDeps.setPassword('u1', STRONG)).rejects.toThrow('Failed to set password: weak');
  });

  it('clearMustChange clears the flag with the service role and throws on failure', async () => {
    eq.mockResolvedValueOnce({ error: null });
    await ownPasswordDeps.clearMustChange('u1');
    expect(from).toHaveBeenCalledWith('profiles');
    expect(update).toHaveBeenCalledWith({ must_change_password: false });
    expect(eq).toHaveBeenCalledWith('id', 'u1');

    eq.mockResolvedValueOnce({ error: { message: 'db down' } });
    await expect(ownPasswordDeps.clearMustChange('u1')).rejects.toThrow('Failed to clear must_change_password: db down');
  });

  it('audit records the change without the password', async () => {
    createAuditLogEntry.mockResolvedValue(undefined);
    await ownPasswordDeps.audit('u1');
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'u1',
      action: 'UPDATE',
      resource_type: 'user',
      resource_id: 'u1',
      old_data: { must_change_password: true },
      new_data: { must_change_password: false, password_changed: true },
    });
  });
});
