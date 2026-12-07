import { describe, expect, it } from 'vitest';
import { cryptoRandomBytes, generateApiKey, KEY_PREFIX, VISIBLE_LENGTH } from '@/lib/apiKeys/keyFormat';
import { hashApiKey } from '@/lib/apiKeys/hashApiKey';
import { bearerToken } from '@/lib/apiKeys/bearerToken';
import { isPublicApiPath } from '@/lib/apiKeys/publicApiPath';

describe('generateApiKey', () => {
  it('builds qpk_ and 32 bytes in base64url, with the visible prefix taken from it', () => {
    const { secret, prefix } = generateApiKey((length) => new Uint8Array(length).fill(0xfb));
    expect(secret).toMatch(/^qpk_[A-Za-z0-9_-]{43}$/);
    expect(secret).not.toMatch(/[+/=]/);
    expect(secret.startsWith(`${KEY_PREFIX}-_v7`)).toBe(true);
    expect(prefix).toBe(secret.slice(0, VISIBLE_LENGTH));
  });

  it('asks the random source for 32 bytes', () => {
    const lengths: number[] = [];
    generateApiKey((length) => {
      lengths.push(length);
      return new Uint8Array(length);
    });
    expect(lengths).toEqual([32]);
  });

  it('draws different keys from Web Crypto', () => {
    expect(cryptoRandomBytes(32)).toHaveLength(32);
    expect(generateApiKey(cryptoRandomBytes).secret).not.toBe(generateApiKey(cryptoRandomBytes).secret);
  });
});

describe('hashApiKey', () => {
  it('is SHA-256 in lowercase hex', async () => {
    expect(await hashApiKey('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('bearerToken', () => {
  it('reads the token of a Bearer header, case-insensitively', () => {
    expect(bearerToken('Bearer qpk_abc')).toBe('qpk_abc');
    expect(bearerToken('bearer   qpk_abc ')).toBe('qpk_abc');
  });

  it('answers null for anything else', () => {
    expect(bearerToken(null)).toBeNull();
    expect(bearerToken('Basic dXNlcg==')).toBeNull();
    expect(bearerToken('Bearer ')).toBeNull();
    expect(bearerToken('Bearer a b')).toBeNull();
  });
});

describe('isPublicApiPath', () => {
  it('matches /api/v1 and what is under it only', () => {
    expect(isPublicApiPath('/api/v1')).toBe(true);
    expect(isPublicApiPath('/api/v1/submissions')).toBe(true);
    expect(isPublicApiPath('/api/v10')).toBe(false);
    expect(isPublicApiPath('/api/submissions')).toBe(false);
  });
});
