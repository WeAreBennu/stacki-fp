import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createModeCache,
  signInModeFor,
  mustChangePasswordNow,
  parseClientSignInMode,
  requiresEmailLinkSession,
  usesPassword,
} from '@/lib/auth/clientSignInMode';

describe('parseClientSignInMode', () => {
  it('keeps a known mode and defaults anything else to password', () => {
    expect(parseClientSignInMode('email_link')).toBe('email_link');
    expect(parseClientSignInMode('password')).toBe('password');
    expect(parseClientSignInMode(undefined)).toBe('password');
    expect(parseClientSignInMode('magic')).toBe('password');
  });
});

describe('usesPassword / requiresEmailLinkSession', () => {
  it.each(['admin', 'developer'] as const)('%s always uses a password', (role) => {
    expect(usesPassword(role, 'password')).toBe(true);
    expect(usesPassword(role, 'email_link')).toBe(true);
    expect(requiresEmailLinkSession(role, 'email_link')).toBe(false);
  });

  it('a client uses a password only in password mode', () => {
    expect(usesPassword('client', 'password')).toBe(true);
    expect(usesPassword('client', 'email_link')).toBe(false);
    expect(requiresEmailLinkSession('client', 'password')).toBe(false);
    expect(requiresEmailLinkSession('client', 'email_link')).toBe(true);
  });
});

describe('mustChangePasswordNow', () => {
  it('applies the flag only to someone who signs in with a password', () => {
    expect(mustChangePasswordNow({ role: 'client', must_change_password: true }, 'password')).toBe(true);
    expect(mustChangePasswordNow({ role: 'client', must_change_password: true }, 'email_link')).toBe(false);
    expect(mustChangePasswordNow({ role: 'admin', must_change_password: true }, 'email_link')).toBe(true);
    expect(mustChangePasswordNow({ role: 'admin', must_change_password: false }, 'password')).toBe(false);
  });
});

describe('createModeCache', () => {
  let clock = 0;
  const load = vi.fn();
  const get = () => createModeCache({ load, now: () => clock, ttlMs: 1000 });

  beforeEach(() => {
    clock = 0;
    load.mockReset();
  });

  it('loads once, serves the cached mode within the TTL, and reloads after it', async () => {
    load.mockResolvedValueOnce('password').mockResolvedValueOnce('email_link');
    const mode = get();

    expect(await mode()).toBe('password');
    clock = 999;
    expect(await mode()).toBe('password');
    expect(load).toHaveBeenCalledTimes(1);

    clock = 1000;
    expect(await mode()).toBe('email_link');
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('does not cache a failed load', async () => {
    load.mockRejectedValueOnce(new Error('db down')).mockResolvedValueOnce('email_link');
    const mode = get();

    await expect(mode()).rejects.toThrow('db down');
    expect(await mode()).toBe('email_link');
  });
});

describe('signInModeFor', () => {
  it('is password for staff without reading the mode', async () => {
    const load = vi.fn();
    expect(await signInModeFor('admin', load)).toBe('password');
    expect(await signInModeFor('developer', load)).toBe('password');
    expect(load).not.toHaveBeenCalled();
  });

  it("reads the clients' mode for a client", async () => {
    expect(await signInModeFor('client', async () => 'email_link')).toBe('email_link');
  });
});
