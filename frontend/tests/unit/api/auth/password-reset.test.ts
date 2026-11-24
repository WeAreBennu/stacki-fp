import { describe, it, expect, vi, beforeEach } from 'vitest';

const { findResetAccount, sendPasswordResetEmail, getClientSignInMode, logError } = vi.hoisted(() => ({
  findResetAccount: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  getClientSignInMode: vi.fn(),
  logError: vi.fn(),
}));
vi.mock('@/lib/auth/passwordResetEmail', () => ({ findResetAccount, sendPasswordResetEmail }));
vi.mock('@/lib/auth/clientSignInModeStore', () => ({ getClientSignInMode }));
vi.mock('@/lib/logging/logger', () => ({ logger: { error: logError } }));

import { POST } from '@/pages/api/auth/password-reset';

const SITE = 'http://localhost:4321';
const MESSAGE = 'If that email has an account, a reset link is on its way.';

function call(body: string, contentType = 'application/json') {
  const request = new Request(`${SITE}/api/auth/password-reset`, { method: 'POST', headers: { 'Content-Type': contentType }, body });
  return POST({ request, url: new URL(request.url) } as any);
}

describe('POST /api/auth/password-reset', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    getClientSignInMode.mockResolvedValue('password');
    sendPasswordResetEmail.mockResolvedValue(undefined);
  });

  it('sends the email to a password user, with the link landing on /auth/confirm', async () => {
    findResetAccount.mockResolvedValue({ role: 'client', is_active: true });
    const response = await call(JSON.stringify({ email: ' Pat@Example.com' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ message: MESSAGE });
    expect(sendPasswordResetEmail).toHaveBeenCalledWith('pat@example.com', `${SITE}/auth/confirm`);
  });

  it('uses PUBLIC_SITE_URL for the link when it is set', async () => {
    vi.stubEnv('PUBLIC_SITE_URL', 'https://portal.example.com');
    findResetAccount.mockResolvedValue({ role: 'admin', is_active: true });
    await call(JSON.stringify({ email: 'boss@example.com' }));
    expect(sendPasswordResetEmail).toHaveBeenCalledWith('boss@example.com', 'https://portal.example.com/auth/confirm');
  });

  it.each([
    ['an unknown address', null, 'password'],
    ['a client in email_link mode', { role: 'client', is_active: true }, 'email_link'],
  ])('answers the same for %s and sends nothing', async (_label, account, mode) => {
    findResetAccount.mockResolvedValue(account);
    getClientSignInMode.mockResolvedValue(mode);
    const response = await call(JSON.stringify({ email: 'pat@example.com' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ message: MESSAGE });
    expect(sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it('answers the same when GoTrue rate-limits, and logs it', async () => {
    findResetAccount.mockResolvedValue({ role: 'client', is_active: true });
    sendPasswordResetEmail.mockRejectedValue(new Error('Reset email refused: 429 over_email_send_rate_limit'));
    const response = await call(JSON.stringify({ email: 'pat@example.com' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ message: MESSAGE });
    expect(logError).toHaveBeenCalledWith('Password reset request failed', { reason: 'Reset email refused: 429 over_email_send_rate_limit' });
  });

  it('refuses a malformed email with a field error', async () => {
    const response = await call(JSON.stringify({ email: 'nope' }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Validation failed', details: { email: 'Enter a valid email' } });
    expect(findResetAccount).not.toHaveBeenCalled();
  });

  it('refuses invalid JSON and a non-JSON body', async () => {
    expect((await call('{')).status).toBe(400);
    expect((await call('email=pat@example.com', 'application/x-www-form-urlencoded')).status).toBe(415);
    expect(findResetAccount).not.toHaveBeenCalled();
  });
});
