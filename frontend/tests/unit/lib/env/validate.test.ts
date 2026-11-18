import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getEnvVar, validateEnv, isProduction, readEnv } from '@/lib/env/validate';

// Mirrors the deployed Worker: the build-time object holds only PUBLIC_*
// values, and secrets arrive in the runtime object.
describe('readEnv', () => {
  const buildTime = { PUBLIC_SUPABASE_URL: 'https://build.example', SSR: true };
  const runtime = { PUBLIC_SUPABASE_URL: 'https://runtime.example', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_x' };

  it('prefers the build-time value when both sources hold the key', () => {
    expect(readEnv('PUBLIC_SUPABASE_URL', [buildTime, runtime])).toBe('https://build.example');
  });

  it('falls back to the runtime source for a secret the build never saw', () => {
    expect(readEnv('SUPABASE_SERVICE_ROLE_KEY', [buildTime, runtime])).toBe('sb_secret_x');
  });

  it('skips missing sources, empty strings and non-string values', () => {
    expect(readEnv('K', [undefined, { K: '' }, { K: 'value' }])).toBe('value');
    expect(readEnv('SSR', [buildTime])).toBeUndefined();
  });

  it('returns undefined when no source holds the key', () => {
    expect(readEnv('MISSING', [buildTime, runtime])).toBeUndefined();
  });
});

describe('getEnvVar', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should return value when variable exists', () => {
    process.env.TEST_VAR = 'test-value';
    
    const result = getEnvVar('TEST_VAR');
    
    expect(result).toBe('test-value');
  });

  it('should throw when required variable is missing', () => {
    delete process.env.REQUIRED_VAR;
    
    expect(() => {
      getEnvVar('REQUIRED_VAR', { required: true });
    }).toThrow('Missing required environment variable: REQUIRED_VAR');
  });

  it('should return fallback when variable is missing', () => {
    delete process.env.MISSING_VAR;
    
    const result = getEnvVar('MISSING_VAR', { fallback: 'default-value' });
    
    expect(result).toBe('default-value');
  });
});

describe('validateEnv', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should throw when required variables are missing', () => {
    delete process.env.PUBLIC_SUPABASE_URL;
    delete process.env.PUBLIC_SUPABASE_ANON_KEY;
    
    expect(() => {
      validateEnv();
    }).toThrow('Missing required environment variables');
  });

  it('should succeed when all required variables are present', () => {
    process.env.PUBLIC_SUPABASE_URL = 'http://localhost:8000';
    process.env.PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';
    
    expect(() => {
      validateEnv();
    }).not.toThrow();
  });
});

describe('isProduction', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should return true when NODE_ENV is production', () => {
    process.env.NODE_ENV = 'production';
    
    expect(isProduction()).toBe(true);
  });

  it('should return false when NODE_ENV is development', () => {
    process.env.NODE_ENV = 'development';
    
    expect(isProduction()).toBe(false);
  });

  it('should return false when NODE_ENV is not set', () => {
    delete process.env.NODE_ENV;
    
    expect(isProduction()).toBe(false);
  });
});
