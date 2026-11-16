import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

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
  PROBE_FAILED_MESSAGE,
  SAME_PASSWORD_MESSAGE,
  probeResult,
} from '@/lib/users/ownPassword';

describe('probeResult', () => {
  it('a session means the password is the current one', () => {
    expect(probeResult({ session: { access_token: 't' }, error: null })).toBe('matches');
  });

  it('only invalid credentials mean it differs', () => {
    expect(probeResult({ session: null, error: { code: 'invalid_credentials', status: 400 } })).toBe('differs');
    expect(probeResult({ session: null, error: { status: 400, message: 'Invalid login credentials' } })).toBe('differs');
  });

  it.each([
    ['a rate limit', { code: 'over_request_rate_limit', status: 429, message: 'Too many requests' }],
    ['an outage', { status: 500, message: 'Internal error' }],
    ['a hook refusal', { status: 403, message: 'This account is deactivated' }],
    ['a 400 with another message', { status: 400 }],
  ])('anything else is unknown: %s', (_label, error) => {
    expect(probeResult({ session: null, error })).toBe('unknown');
  });

  it('no error and no session is unknown', () => {
    expect(probeResult({ session: null, error: null })).toBe('unknown');
  });
});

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
    probePassword: vi.fn().mockResolvedValue('differs'),
    setPassword: vi.fn().mockResolvedValue('ok'),
    clearMustChange: vi.fn().mockResolvedValue(undefined),
    audit: vi.fn().mockResolvedValue(undefined),
  });
  const input = { userId: 'u1', email: 'c@example.com', password: STRONG, accessToken: 'user-jwt' };

  it('sets the password, clears the flag and audits it', async () => {
    const d = deps();
    expect(await changeOwnPassword(input, d)).toEqual({ ok: true });
    expect(d.probePassword).toHaveBeenCalledWith('c@example.com', STRONG);
    expect(d.setPassword).toHaveBeenCalledWith('user-jwt', STRONG);
    expect(d.clearMustChange).toHaveBeenCalledWith('u1');
    expect(d.audit).toHaveBeenCalledWith('u1');
  });

  it('refuses the temporary password and changes nothing', async () => {
    const d = deps();
    d.probePassword.mockResolvedValue('matches');
    expect(await changeOwnPassword(input, d)).toEqual({ ok: false, message: SAME_PASSWORD_MESSAGE });
    expect(d.setPassword).not.toHaveBeenCalled();
    expect(d.clearMustChange).not.toHaveBeenCalled();
  });

  it('fails closed: when the check cannot tell, it asks to try again and changes nothing', async () => {
    const d = deps();
    d.probePassword.mockResolvedValue('unknown');
    expect(await changeOwnPassword(input, d)).toEqual({ ok: false, message: PROBE_FAILED_MESSAGE });
    expect(d.setPassword).not.toHaveBeenCalled();
  });

  it('refuses it too when GoTrue reports the same password, and keeps the flag', async () => {
    const d = deps();
    d.setPassword.mockResolvedValue('same');
    expect(await changeOwnPassword(input, d)).toEqual({ ok: false, message: SAME_PASSWORD_MESSAGE });
    expect(d.clearMustChange).not.toHaveBeenCalled();
    expect(d.audit).not.toHaveBeenCalled();
  });
});

describe('ownPasswordDeps (I/O)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('probePassword: matches when a probe sign-in succeeds, and signs that probe out locally', async () => {
    probe.auth.signInWithPassword.mockResolvedValue({ data: { session: { access_token: 't' } }, error: null });
    expect(await ownPasswordDeps.probePassword('c@example.com', STRONG)).toBe('matches');
    expect(createClient).toHaveBeenCalledWith(import.meta.env.PUBLIC_SUPABASE_URL, import.meta.env.PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    expect(probe.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('probePassword: differs on invalid credentials, without signing anything out', async () => {
    probe.auth.signInWithPassword.mockResolvedValue({
      data: { session: null },
      error: { message: 'Invalid login credentials', code: 'invalid_credentials', status: 400 },
    });
    expect(await ownPasswordDeps.probePassword('c@example.com', STRONG)).toBe('differs');
    expect(probe.auth.signOut).not.toHaveBeenCalled();
  });

  it('probePassword: unknown on any other failure', async () => {
    probe.auth.signInWithPassword.mockResolvedValue({ data: { session: null }, error: { message: 'Too many requests', status: 429 } });
    expect(await ownPasswordDeps.probePassword('c@example.com', STRONG)).toBe('unknown');
  });

  describe("setPassword: through the user's own session, so GoTrue keeps it and signs out the others", () => {
    const fetchMock = vi.fn();
    beforeEach(() => vi.stubGlobal('fetch', fetchMock));
    afterEach(() => vi.unstubAllGlobals());

    it("PUTs /auth/v1/user with the user's token, never the admin API", async () => {
      fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
      expect(await ownPasswordDeps.setPassword('user-jwt', STRONG)).toBe('ok');

      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe(`${import.meta.env.PUBLIC_SUPABASE_URL}/auth/v1/user`);
      expect(init.method).toBe('PUT');
      expect(init.headers).toMatchObject({ Authorization: 'Bearer user-jwt', apikey: import.meta.env.PUBLIC_SUPABASE_ANON_KEY });
      expect(JSON.parse(init.body)).toEqual({ password: STRONG });
      expect(updateUserById).not.toHaveBeenCalled();
    });

    it("reports GoTrue's same_password", async () => {
      fetchMock.mockResolvedValue(new Response(JSON.stringify({ error_code: 'same_password' }), { status: 422 }));
      expect(await ownPasswordDeps.setPassword('user-jwt', STRONG)).toBe('same');
    });

    it('throws on any other failure, with or without a JSON body', async () => {
      fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ error_code: 'weak_password' }), { status: 422 }));
      await expect(ownPasswordDeps.setPassword('user-jwt', STRONG)).rejects.toThrow('Failed to set password: 422 weak_password');
      fetchMock.mockResolvedValueOnce(new Response('bad gateway', { status: 502 }));
      await expect(ownPasswordDeps.setPassword('user-jwt', STRONG)).rejects.toThrow('Failed to set password: 502');
    });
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
