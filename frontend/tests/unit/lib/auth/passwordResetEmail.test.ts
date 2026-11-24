import { describe, it, expect, vi, beforeEach } from 'vitest';

const { maybeSingle, eq, select, from, resetPasswordForEmail, createClient } = vi.hoisted(() => {
  const maybeSingle = vi.fn();
  const eq = vi.fn(() => ({ maybeSingle }));
  const select = vi.fn(() => ({ eq }));
  const resetPasswordForEmail = vi.fn();
  return {
    maybeSingle,
    eq,
    select,
    from: vi.fn(() => ({ select })),
    resetPasswordForEmail,
    createClient: vi.fn(() => ({ auth: { resetPasswordForEmail } })),
  };
});
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ from }) }));
vi.mock('@supabase/supabase-js', () => ({ createClient }));

import { findResetAccount, sendPasswordResetEmail } from '@/lib/auth/passwordResetEmail';

describe('findResetAccount', () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads the profile's role and activation by email", async () => {
    maybeSingle.mockResolvedValue({ data: { role: 'client', is_active: true }, error: null });
    expect(await findResetAccount('pat@example.com')).toEqual({ role: 'client', is_active: true });
    expect(from).toHaveBeenCalledWith('profiles');
    expect(select).toHaveBeenCalledWith('role, is_active');
    expect(eq).toHaveBeenCalledWith('email', 'pat@example.com');
  });

  it('is null when there is no profile', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await findResetAccount('nobody@example.com')).toBeNull();
  });

  it('throws on a database error', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: { message: 'down' } });
    await expect(findResetAccount('pat@example.com')).rejects.toThrow('Failed to look up the account: down');
  });
});

describe('sendPasswordResetEmail', () => {
  beforeEach(() => vi.clearAllMocks());

  it('asks GoTrue for a recovery email with a non-persisting client', async () => {
    resetPasswordForEmail.mockResolvedValue({ error: null });
    await sendPasswordResetEmail('pat@example.com', 'https://portal.example.com/auth/confirm');
    expect(resetPasswordForEmail).toHaveBeenCalledWith('pat@example.com', { redirectTo: 'https://portal.example.com/auth/confirm' });
    expect(createClient).toHaveBeenCalledWith(expect.anything(), expect.anything(), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  });

  it('throws with the status and code GoTrue gave', async () => {
    resetPasswordForEmail.mockResolvedValue({ error: { status: 429, code: 'over_email_send_rate_limit', message: 'x' } });
    await expect(sendPasswordResetEmail('pat@example.com', 'http://x/auth/confirm')).rejects.toThrow('Reset email refused: 429 over_email_send_rate_limit');
  });

  it('throws without a code too', async () => {
    resetPasswordForEmail.mockResolvedValue({ error: { message: 'fetch failed' } });
    await expect(sendPasswordResetEmail('pat@example.com', 'http://x/auth/confirm')).rejects.toThrow('Reset email refused: fetch failed');
  });
});
