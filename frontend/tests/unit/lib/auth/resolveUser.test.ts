import { describe, it, expect, vi, beforeEach } from 'vitest';

const { bearerGetUser, sessionGetUser, getProfile } = vi.hoisted(() => ({
  bearerGetUser: vi.fn(),
  sessionGetUser: vi.fn(),
  getProfile: vi.fn(),
}));

vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ auth: { getUser: bearerGetUser } }) }));
vi.mock('@/lib/auth/sessionClient', () => ({ createSessionClient: () => ({ auth: { getUser: sessionGetUser } }) }));
vi.mock('@/lib/users/userService', () => ({ getUser: getProfile }));

import { resolveUser } from '@/lib/auth/resolveUser';

const cookies = { set: vi.fn() };
const authUser = { data: { user: { id: 'u1' } }, error: null };
const profile = {
  id: 'u1', email: 'c@example.com', role: 'client', is_active: true,
  first_name: 'Ada', last_name: 'Lovelace', company_name: 'Acme',
};
const bearer = (token: string) => new Request('http://localhost/api/x', { headers: { authorization: `Bearer ${token}` } });

describe('resolveUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProfile.mockResolvedValue(profile);
  });

  it('verifies a Bearer token with the service client', async () => {
    bearerGetUser.mockResolvedValue(authUser);
    const user = await resolveUser(bearer('tok'), cookies);
    expect(bearerGetUser).toHaveBeenCalledWith('tok');
    expect(sessionGetUser).not.toHaveBeenCalled();
    expect(user).toEqual({ id: 'u1', email: 'c@example.com', role: 'client', profileComplete: true, usPerson: false });
  });

  it('falls back to the session cookie when there is no Bearer header', async () => {
    sessionGetUser.mockResolvedValue(authUser);
    const user = await resolveUser(new Request('http://localhost/forms'), cookies);
    expect(sessionGetUser).toHaveBeenCalled();
    expect(user?.id).toBe('u1');
  });

  it('flags a client whose account page is not filled in yet', async () => {
    sessionGetUser.mockResolvedValue(authUser);
    getProfile.mockResolvedValue({ ...profile, first_name: null });
    const user = await resolveUser(new Request('http://localhost/forms'), cookies);
    expect(user?.profileComplete).toBe(false);
  });

  it('passes on admin-verified US person status', async () => {
    sessionGetUser.mockResolvedValue(authUser);
    getProfile.mockResolvedValue({ ...profile, us_person_verified: true });
    expect((await resolveUser(new Request('http://localhost/forms'), cookies))?.usPerson).toBe(true);
  });

  it('returns null when there is no valid session', async () => {
    sessionGetUser.mockResolvedValue({ data: { user: null }, error: { message: 'no session' } });
    expect(await resolveUser(new Request('http://localhost/'), cookies)).toBeNull();
  });

  it('does not fall back to the cookie when a Bearer token is invalid', async () => {
    bearerGetUser.mockResolvedValue({ data: { user: null }, error: { message: 'bad jwt' } });
    expect(await resolveUser(bearer('bad'), cookies)).toBeNull();
    expect(sessionGetUser).not.toHaveBeenCalled();
  });

  it('returns null for a deactivated or missing profile', async () => {
    bearerGetUser.mockResolvedValue(authUser);
    getProfile.mockResolvedValueOnce({ ...profile, is_active: false });
    expect(await resolveUser(bearer('tok'), cookies)).toBeNull();
    getProfile.mockResolvedValueOnce(null);
    expect(await resolveUser(bearer('tok'), cookies)).toBeNull();
  });

  it('returns null instead of throwing when verification fails', async () => {
    bearerGetUser.mockRejectedValue(new Error('network'));
    expect(await resolveUser(bearer('tok'), cookies)).toBeNull();
  });
});
