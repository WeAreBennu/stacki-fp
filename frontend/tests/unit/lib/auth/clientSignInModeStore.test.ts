import { describe, it, expect, vi, beforeEach } from 'vitest';

const { maybeSingle, select, from } = vi.hoisted(() => {
  const maybeSingle = vi.fn();
  const select = vi.fn(() => ({ maybeSingle }));
  const from = vi.fn(() => ({ select }));
  return { maybeSingle, select, from };
});
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ from }) }));

import { getClientSignInMode, loadClientSignInMode, MODE_CACHE_TTL_MS } from '@/lib/auth/clientSignInModeStore';

describe('loadClientSignInMode', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reads the one auth_settings row', async () => {
    maybeSingle.mockResolvedValue({ data: { client_sign_in_mode: 'email_link' }, error: null });
    expect(await loadClientSignInMode()).toBe('email_link');
    expect(from).toHaveBeenCalledWith('auth_settings');
    expect(select).toHaveBeenCalledWith('client_sign_in_mode');
  });

  it('defaults to password when the row is missing', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await loadClientSignInMode()).toBe('password');
  });

  it('throws when the read fails', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: { message: 'permission denied' } });
    await expect(loadClientSignInMode()).rejects.toThrow('Failed to read client sign-in mode: permission denied');
  });
});

describe('getClientSignInMode', () => {
  it('is a cached reader with a short TTL', async () => {
    maybeSingle.mockResolvedValue({ data: { client_sign_in_mode: 'password' }, error: null });
    expect(await getClientSignInMode()).toBe('password');
    expect(MODE_CACHE_TTL_MS).toBe(30_000);
  });
});
