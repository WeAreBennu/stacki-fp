import { describe, it, expect, vi } from 'vitest';
import {
  canResetPassword,
  forgotPasswordSchema,
  requestPasswordReset,
  type ForgotPasswordDeps,
  type ResetAccount,
} from '@/lib/auth/forgotPassword';

describe('forgotPasswordSchema', () => {
  it('trims and lowercases the email', () => {
    expect(forgotPasswordSchema.parse({ email: '  Pat@Example.COM ' })).toEqual({ email: 'pat@example.com' });
  });

  it.each([[{}], [{ email: '' }], [{ email: 'nope' }], [{ email: `${'a'.repeat(250)}@x.com` }], [null]])('refuses %o', (body) => {
    expect(forgotPasswordSchema.safeParse(body).success).toBe(false);
  });
});

describe('canResetPassword', () => {
  const account = (overrides: Partial<ResetAccount> = {}): ResetAccount => ({ role: 'client', is_active: true, ...overrides });

  it('allows an active password user', () => {
    expect(canResetPassword(account(), 'password')).toBe(true);
    expect(canResetPassword(account({ role: 'admin' }), 'email_link')).toBe(true);
  });

  it('refuses no account, a deactivated one, and a client in email_link mode', () => {
    expect(canResetPassword(null, 'password')).toBe(false);
    expect(canResetPassword(account({ is_active: false }), 'password')).toBe(false);
    expect(canResetPassword(account(), 'email_link')).toBe(false);
  });
});

function deps(overrides: Partial<ForgotPasswordDeps> = {}): ForgotPasswordDeps {
  return {
    findAccount: vi.fn().mockResolvedValue({ role: 'client', is_active: true }),
    loadMode: vi.fn().mockResolvedValue('password'),
    sendResetEmail: vi.fn().mockResolvedValue(undefined),
    logError: vi.fn(),
    ...overrides,
  };
}

describe('requestPasswordReset', () => {
  it('sends the reset email to an eligible account', async () => {
    const d = deps();
    await requestPasswordReset('pat@example.com', d);
    expect(d.findAccount).toHaveBeenCalledWith('pat@example.com');
    expect(d.sendResetEmail).toHaveBeenCalledWith('pat@example.com');
    expect(d.logError).not.toHaveBeenCalled();
  });

  it('does not read the mode for staff', async () => {
    const d = deps({ findAccount: vi.fn().mockResolvedValue({ role: 'developer', is_active: true }) });
    await requestPasswordReset('dev@example.com', d);
    expect(d.loadMode).not.toHaveBeenCalled();
    expect(d.sendResetEmail).toHaveBeenCalled();
  });

  it.each([
    ['no account', deps({ findAccount: vi.fn().mockResolvedValue(null) })],
    ['a client in email_link mode', deps({ loadMode: vi.fn().mockResolvedValue('email_link') })],
  ])('sends nothing for %s', async (_label, d) => {
    await requestPasswordReset('pat@example.com', d);
    expect(d.sendResetEmail).not.toHaveBeenCalled();
  });

  it('logs a failure (rate limit, outage) without the address and resolves anyway', async () => {
    const d = deps({ sendResetEmail: vi.fn().mockRejectedValue(new Error('429 over_email_send_rate_limit')) });
    await expect(requestPasswordReset('pat@example.com', d)).resolves.toBeUndefined();
    expect(d.logError).toHaveBeenCalledWith('Password reset request failed', { reason: '429 over_email_send_rate_limit' });
  });

  it('logs a non-Error failure too', async () => {
    const d = deps({ findAccount: vi.fn().mockRejectedValue('boom') });
    await requestPasswordReset('pat@example.com', d);
    expect(d.logError).toHaveBeenCalledWith('Password reset request failed', { reason: 'boom' });
  });
});
