import { describe, it, expect, vi, afterEach } from 'vitest';
import { getEnvVar, validateEnv, isProduction } from '@/lib/env/validate';

describe('env validate (coverage)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns the value when set', () => {
    vi.stubEnv('COVERAGE_TEST_VAR', 'hello');
    expect(getEnvVar('COVERAGE_TEST_VAR')).toBe('hello');
  });

  it('returns an empty string when unset and no options are given', () => {
    vi.stubEnv('COVERAGE_TEST_VAR', '');
    expect(getEnvVar('COVERAGE_TEST_VAR')).toBe('');
  });

  it('throws when a required variable is missing', () => {
    vi.stubEnv('COVERAGE_TEST_VAR', '');
    expect(() => getEnvVar('COVERAGE_TEST_VAR', { required: true })).toThrow(
      'Missing required environment variable: COVERAGE_TEST_VAR'
    );
  });

  it('returns the fallback when missing and not required', () => {
    vi.stubEnv('COVERAGE_TEST_VAR', '');
    expect(getEnvVar('COVERAGE_TEST_VAR', { fallback: 'dflt' })).toBe('dflt');
  });

  it('prefers the real value over the fallback', () => {
    vi.stubEnv('COVERAGE_TEST_VAR', 'real');
    expect(getEnvVar('COVERAGE_TEST_VAR', { fallback: 'dflt' })).toBe('real');
  });

  it('validateEnv passes when both required variables are set', () => {
    vi.stubEnv('PUBLIC_SUPABASE_URL', 'http://x');
    vi.stubEnv('PUBLIC_SUPABASE_ANON_KEY', 'k');
    expect(() => validateEnv()).not.toThrow();
  });

  it('validateEnv lists every missing required variable', () => {
    vi.stubEnv('PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('PUBLIC_SUPABASE_ANON_KEY', '');
    expect(() => validateEnv()).toThrow(
      'Missing required environment variables: PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY'
    );
  });

  it('validateEnv names only the variable that is missing', () => {
    vi.stubEnv('PUBLIC_SUPABASE_URL', 'http://x');
    vi.stubEnv('PUBLIC_SUPABASE_ANON_KEY', '');
    expect(() => validateEnv()).toThrow(
      'Missing required environment variables: PUBLIC_SUPABASE_ANON_KEY'
    );
  });

  it('isProduction is true only for NODE_ENV=production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(isProduction()).toBe(true);
    vi.stubEnv('NODE_ENV', 'development');
    expect(isProduction()).toBe(false);
  });
});
