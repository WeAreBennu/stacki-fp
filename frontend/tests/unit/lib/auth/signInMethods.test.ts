import { describe, it, expect } from 'vitest';
import { isEmailLinkSession, signInMethods } from '@/lib/auth/signInMethods';
import { CLIENT_LINK_ONLY_MESSAGE, loginPathFor, loginRefusalMessage, PASSWORD_NOT_ALLOWED } from '@/lib/auth/signInRefusal';

const base64url = (value: unknown) =>
  btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const token = (payload: unknown) => `header.${base64url(payload)}.signature`;

describe('signInMethods', () => {
  it('reads the methods from an amr array of { method, timestamp } objects', () => {
    const amr = [{ method: 'otp', timestamp: 1 }, { method: 'password', timestamp: 2 }];
    expect(signInMethods(token({ amr }))).toEqual(['otp', 'password']);
  });

  it('accepts plain method strings', () => {
    expect(signInMethods(token({ amr: ['password'] }))).toEqual(['password']);
  });

  it('skips entries that carry no method name', () => {
    expect(signInMethods(token({ amr: [null, {}, { method: 5 }, { method: 'otp' }] }))).toEqual(['otp']);
  });

  it('returns no methods when the claim is missing or not an array', () => {
    expect(signInMethods(token({}))).toEqual([]);
    expect(signInMethods(token({ amr: 'password' }))).toEqual([]);
  });

  it('returns no methods for a token that is not a readable JWT', () => {
    expect(signInMethods('not-a-jwt')).toEqual([]);
    expect(signInMethods('a.%%%.c')).toEqual([]);
    expect(signInMethods(`a.${btoa('not json')}.c`)).toEqual([]);
  });
});

describe('isEmailLinkSession', () => {
  it('is true for an otp session', () => {
    expect(isEmailLinkSession(token({ amr: [{ method: 'otp' }] }))).toBe(true);
  });

  it('is false when password is among the methods', () => {
    expect(isEmailLinkSession(token({ amr: [{ method: 'otp' }, { method: 'password' }] }))).toBe(false);
  });

  it('fails closed: no token, an unreadable token or no amr is not an email link', () => {
    expect(isEmailLinkSession(null)).toBe(false);
    expect(isEmailLinkSession('garbage')).toBe(false);
    expect(isEmailLinkSession(token({}))).toBe(false);
    expect(isEmailLinkSession(token({ amr: [] }))).toBe(false);
  });
});

describe('loginRefusalMessage', () => {
  it('explains a password refusal and ignores any other reason', () => {
    expect(loginRefusalMessage(PASSWORD_NOT_ALLOWED)).toBe(CLIENT_LINK_ONLY_MESSAGE);
    expect(loginRefusalMessage('something_else')).toBeNull();
    expect(loginRefusalMessage(null)).toBeNull();
    expect(loginRefusalMessage('constructor')).toBeNull();
  });

  it('explains every email-link refusal', () => {
    expect(loginRefusalMessage('link_invalid')).toMatch(/invalid, expired or already used/);
    expect(loginRefusalMessage('account_deactivated')).toBe('This account is deactivated');
    expect(loginRefusalMessage('no_account')).toMatch(/not set up yet/);
  });

  it('builds the login path for a reason', () => {
    expect(loginPathFor('link_invalid')).toBe('/auth/login?reason=link_invalid');
  });
});
