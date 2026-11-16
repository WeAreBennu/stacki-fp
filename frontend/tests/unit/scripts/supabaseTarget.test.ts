import { describe, expect, it } from 'vitest';
import {
  assertLocalOrAllowed, flagValue, hasFlag, isCreatorRole, isLocalSupabaseUrl, resolveCreatorEmail,
} from '../../../../scripts/lib/supabaseTarget';

describe('isLocalSupabaseUrl', () => {
  it.each([
    'http://localhost:8000', 'http://127.0.0.1:54321', 'http://[::1]:8000', 'http://api.localhost:8000', 'HTTP://LOCALHOST',
  ])('treats %s as local', url => expect(isLocalSupabaseUrl(url)).toBe(true));

  it.each([
    'https://abcd.supabase.co', 'https://localhost.evil.com', 'http://notlocalhost', 'http://10.0.0.5:8000', 'not a url', '',
  ])('treats %s as remote', url => expect(isLocalSupabaseUrl(url)).toBe(false));
});

describe('flagValue / hasFlag', () => {
  it('reads --name value and --name=value', () => {
    expect(flagValue(['--creator', 'a@b.co'], 'creator')).toBe('a@b.co');
    expect(flagValue(['--creator=a@b.co'], 'creator')).toBe('a@b.co');
  });
  it('returns undefined when absent, valueless or followed by another flag', () => {
    expect(flagValue([], 'creator')).toBeUndefined();
    expect(flagValue(['--creator'], 'creator')).toBeUndefined();
    expect(flagValue(['--creator', '--allow-remote'], 'creator')).toBeUndefined();
    expect(flagValue(['--creator='], 'creator')).toBeUndefined();
  });
  it('detects bare flags exactly', () => {
    expect(hasFlag(['--allow-remote'], 'allow-remote')).toBe(true);
    expect(hasFlag(['--allow-remote=1', 'allow-remote'], 'allow-remote')).toBe(false);
  });
});

describe('resolveCreatorEmail', () => {
  const remote = 'https://abcd.supabase.co';
  it('defaults to the QA developer only for a local target', () => {
    expect(resolveCreatorEmail({ url: 'http://localhost:8000', argv: [], env: {} })).toBe('dev1@qp.local');
  });
  it('fails clearly for a remote target without a creator', () => {
    expect(() => resolveCreatorEmail({ url: remote, argv: [], env: {} })).toThrow(/--creator.*SEED_CREATOR_EMAIL/s);
  });
  it('prefers the flag over the env var and normalises case', () => {
    expect(resolveCreatorEmail({ url: remote, argv: ['--creator', ' Boss@QP.com '], env: { SEED_CREATOR_EMAIL: 'x@y.co' } })).toBe('boss@qp.com');
    expect(resolveCreatorEmail({ url: remote, argv: [], env: { SEED_CREATOR_EMAIL: 'x@y.co' } })).toBe('x@y.co');
  });
  it('honours an explicit creator locally too', () => {
    expect(resolveCreatorEmail({ url: 'http://localhost:8000', argv: ['--creator=admin1@qp.local'], env: {} })).toBe('admin1@qp.local');
  });
});

describe('isCreatorRole', () => {
  it('accepts admin and developer only', () => {
    expect(isCreatorRole('admin')).toBe(true);
    expect(isCreatorRole('developer')).toBe(true);
    expect(isCreatorRole('client')).toBe(false);
    expect(isCreatorRole(undefined)).toBe(false);
  });
});

describe('assertLocalOrAllowed', () => {
  it('allows a local URL', () => {
    expect(() => assertLocalOrAllowed('seed-qa-users.ts', 'http://localhost:8000', [])).not.toThrow();
  });
  it('refuses a remote URL and explains why', () => {
    expect(() => assertLocalOrAllowed('seed-qa-users.ts', 'https://abcd.supabase.co', []))
      .toThrow(/seed-qa-users\.ts.*well-known passwords.*--allow-remote/s);
  });
  it('allows a remote URL with --allow-remote', () => {
    expect(() => assertLocalOrAllowed('seed-qa-users.ts', 'https://abcd.supabase.co', ['--allow-remote'])).not.toThrow();
  });
});
