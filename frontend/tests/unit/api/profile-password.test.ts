import { describe, it, expect, vi, beforeEach } from 'vitest';

const { changePassword, requestAccessToken, getClientSignInMode } = vi.hoisted(() => ({
  changePassword: vi.fn(),
  requestAccessToken: vi.fn(),
  getClientSignInMode: vi.fn(),
}));
vi.mock('@/lib/users/changePassword', () => ({ changePassword, changePasswordDeps: { marker: 'real deps' } }));
vi.mock('@/lib/auth/sessionClient', () => ({ requestAccessToken }));
vi.mock('@/lib/auth/clientSignInModeStore', () => ({ getClientSignInMode }));

import { PUT } from '@/pages/api/profile/password';

const client = { id: 'u1', email: 'c@example.com', role: 'client', profileComplete: true, mustChangePassword: false };
const admin = { ...client, id: 'a1', email: 'a@example.com', role: 'admin' };
const body = { current_password: 'Old-Pass-Word1', new_password: 'Brand-New-Pass1', confirm_password: 'Brand-New-Pass1' };

const ctx = (user: unknown, payload: unknown = body) =>
  ({
    locals: { user },
    cookies: {},
    request: new Request('http://localhost/api/profile/password', {
      method: 'PUT',
      body: typeof payload === 'string' ? payload : JSON.stringify(payload),
    }),
  }) as any;

describe('PUT /api/profile/password', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getClientSignInMode.mockResolvedValue('password');
    requestAccessToken.mockResolvedValue('token');
    changePassword.mockResolvedValue({ ok: true });
  });

  it('returns 401 when signed out', async () => {
    expect((await PUT(ctx(null))).status).toBe(401);
  });

  it('changes the own password of the caller with their session', async () => {
    const response = await PUT(ctx(client));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(changePassword).toHaveBeenCalledWith(
      { userId: 'u1', email: 'c@example.com', accessToken: 'token', currentPassword: 'Old-Pass-Word1', newPassword: 'Brand-New-Pass1' },
      { marker: 'real deps' }
    );
  });

  it('refuses a client in email_link mode: they have no password', async () => {
    getClientSignInMode.mockResolvedValue('email_link');
    const response = await PUT(ctx(client));
    expect(response.status).toBe(403);
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('lets staff change it in email_link mode without reading the mode', async () => {
    getClientSignInMode.mockResolvedValue('email_link');
    expect((await PUT(ctx(admin))).status).toBe(200);
    expect(getClientSignInMode).not.toHaveBeenCalled();
  });

  it('refuses invalid JSON, extra or non-string fields', async () => {
    expect((await PUT(ctx(client, '{'))).status).toBe(400);
    const extra = await PUT(ctx(client, { ...body, email: 'x@example.com' }));
    expect(extra.status).toBe(400);
    expect(await extra.json()).toEqual({
      error: 'Validation failed',
      details: { form: 'Send the current password, the new password and its confirmation' },
    });
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('returns field errors for a missing current password or an unconfirmed new one', async () => {
    const response = await PUT(ctx(client, { ...body, current_password: '', confirm_password: 'x' }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: 'Validation failed',
      details: { current_password: 'Enter your current password', confirm_password: 'The passwords do not match' },
    });
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('returns 401 without a session token', async () => {
    requestAccessToken.mockResolvedValue(null);
    expect((await PUT(ctx(client))).status).toBe(401);
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('returns the refusal of the change as field errors', async () => {
    changePassword.mockResolvedValue({ ok: false, details: { current_password: 'Your current password is not correct' } });
    const response = await PUT(ctx(client));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: 'Validation failed',
      details: { current_password: 'Your current password is not correct' },
    });
  });

  it('answers a safe 500 when something fails', async () => {
    changePassword.mockRejectedValue(new Error('Failed to set password: 500'));
    const response = await PUT(ctx(client));
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain('Failed to set password');
  });
});
