import { describe, it, expect, vi, beforeEach } from 'vitest';

const { bearerGetUser, sessionGetUser, sessionGetSession, getProfile } = vi.hoisted(() => ({
  bearerGetUser: vi.fn(),
  sessionGetUser: vi.fn(),
  sessionGetSession: vi.fn(),
  getProfile: vi.fn(),
}));

vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ auth: { getUser: bearerGetUser } }) }));
vi.mock('@/lib/auth/sessionClient', () => ({ createSessionClient: () => ({ auth: { getUser: sessionGetUser, getSession: sessionGetSession } }) }));
vi.mock('@/lib/users/userService', () => ({ getUser: getProfile }));

import { resolveUser } from '@/lib/auth/resolveUser';

const cookies = { set: vi.fn() };
const authUser = { data: { user: { id: 'u1' } }, error: null };
const profile = {
  id: 'u1', email: 'c@example.com', role: 'client', is_active: true,
  first_name: 'Ada', last_name: 'Lovelace', company_name: 'Acme',
};
const tokenWith = (amr: unknown) =>
  `h.${btoa(JSON.stringify({ amr })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.s`;
const passwordToken = tokenWith([{ method: 'password', timestamp: 1 }]);
const otpToken = tokenWith([{ method: 'otp', timestamp: 1 }]);
const bearer = (token: string) => new Request('http://localhost/api/x', { headers: { authorization: `Bearer ${token}` } });

describe('resolveUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProfile.mockResolvedValue(profile);
    sessionGetSession.mockResolvedValue({ data: { session: { access_token: otpToken } } });
  });

  it('verifies a Bearer token with the service client', async () => {
    bearerGetUser.mockResolvedValue(authUser);
    const { user, accountInactive } = await resolveUser(bearer(otpToken), cookies);
    expect(bearerGetUser).toHaveBeenCalledWith(otpToken);
    expect(sessionGetUser).not.toHaveBeenCalled();
    expect(user).toEqual({ id: 'u1', email: 'c@example.com', role: 'client', profileComplete: true });
    expect(accountInactive).toBe(false);
  });

  it('falls back to the session cookie when there is no Bearer header', async () => {
    sessionGetUser.mockResolvedValue(authUser);
    const { user } = await resolveUser(new Request('http://localhost/forms'), cookies);
    expect(sessionGetUser).toHaveBeenCalled();
    expect(user?.id).toBe('u1');
  });

  it('flags a client whose account page is not filled in yet', async () => {
    sessionGetUser.mockResolvedValue(authUser);
    getProfile.mockResolvedValue({ ...profile, first_name: null });
    const { user } = await resolveUser(new Request('http://localhost/forms'), cookies);
    expect(user?.profileComplete).toBe(false);
  });

  it('returns no user and accountInactive false when there is no valid session', async () => {
    sessionGetUser.mockResolvedValue({ data: { user: null }, error: { message: 'no session' } });
    expect(await resolveUser(new Request('http://localhost/'), cookies)).toEqual({ user: null, accountInactive: false, passwordBlocked: false });
  });

  it('does not fall back to the cookie when a Bearer token is invalid', async () => {
    bearerGetUser.mockResolvedValue({ data: { user: null }, error: { message: 'bad jwt' } });
    expect((await resolveUser(bearer('bad'), cookies)).user).toBeNull();
    expect(sessionGetUser).not.toHaveBeenCalled();
  });

  it('returns no user and flags accountInactive for a deactivated profile', async () => {
    bearerGetUser.mockResolvedValue(authUser);
    getProfile.mockResolvedValueOnce({ ...profile, is_active: false });
    expect(await resolveUser(bearer(otpToken), cookies)).toEqual({ user: null, accountInactive: true, passwordBlocked: false });
  });

  it('returns no user without flagging accountInactive for a missing profile', async () => {
    bearerGetUser.mockResolvedValue(authUser);
    getProfile.mockResolvedValueOnce(null);
    expect(await resolveUser(bearer(otpToken), cookies)).toEqual({ user: null, accountInactive: false, passwordBlocked: false });
  });

  it('returns no user and accountInactive false instead of throwing when verification fails', async () => {
    bearerGetUser.mockRejectedValue(new Error('network'));
    expect(await resolveUser(bearer(otpToken), cookies)).toEqual({ user: null, accountInactive: false, passwordBlocked: false });
  });

  describe('clients sign in with the email link only', () => {
    it('refuses a client whose Bearer token came from a password sign-in', async () => {
      bearerGetUser.mockResolvedValue(authUser);
      expect(await resolveUser(bearer(passwordToken), cookies)).toEqual({
        user: null,
        accountInactive: false,
        passwordBlocked: true,
      });
    });

    it('refuses a client whose session cookie came from a password sign-in', async () => {
      sessionGetUser.mockResolvedValue(authUser);
      sessionGetSession.mockResolvedValue({ data: { session: { access_token: passwordToken } } });
      const resolved = await resolveUser(new Request('http://localhost/forms'), cookies);
      expect(resolved).toEqual({ user: null, accountInactive: false, passwordBlocked: true });
    });

    it('allows a client who signed in with the email link', async () => {
      bearerGetUser.mockResolvedValue(authUser);
      const resolved = await resolveUser(bearer(otpToken), cookies);
      expect(resolved.user?.role).toBe('client');
      expect(resolved.passwordBlocked).toBe(false);
    });

    it.each(['admin', 'developer'])('allows a %s who signed in with a password', async (role) => {
      bearerGetUser.mockResolvedValue(authUser);
      getProfile.mockResolvedValue({ ...profile, role });
      const resolved = await resolveUser(bearer(passwordToken), cookies);
      expect(resolved.user?.role).toBe(role);
      expect(resolved.passwordBlocked).toBe(false);
    });

    it('refuses a client when the cookie session has no readable access token (fails closed)', async () => {
      sessionGetUser.mockResolvedValue(authUser);
      sessionGetSession.mockResolvedValue({ data: { session: null } });
      const resolved = await resolveUser(new Request('http://localhost/forms'), cookies);
      expect(resolved).toEqual({ user: null, accountInactive: false, passwordBlocked: true });
    });

    it('refuses a client whose token has no readable amr claim (fails closed)', async () => {
      bearerGetUser.mockResolvedValue(authUser);
      expect((await resolveUser(bearer(tokenWith(undefined)), cookies)).passwordBlocked).toBe(true);
      expect((await resolveUser(bearer('not-a-jwt'), cookies)).passwordBlocked).toBe(true);
    });

    it('lets staff through whatever their amr says', async () => {
      bearerGetUser.mockResolvedValue(authUser);
      getProfile.mockResolvedValue({ ...profile, role: 'admin' });
      expect((await resolveUser(bearer('not-a-jwt'), cookies)).user?.role).toBe('admin');
    });

    it('reports a deactivated client as inactive, not password-blocked', async () => {
      bearerGetUser.mockResolvedValue(authUser);
      getProfile.mockResolvedValue({ ...profile, is_active: false });
      expect(await resolveUser(bearer(passwordToken), cookies)).toEqual({
        user: null,
        accountInactive: true,
        passwordBlocked: false,
      });
    });
  });
});
