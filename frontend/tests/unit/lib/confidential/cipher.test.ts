import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  encryptValue,
  decryptValue,
  encryptBytes,
  decryptBytes,
  isEncryptedValue,
  ConfidentialKeyMissingError,
} from '@/lib/confidential/cipher';

const KEY = Buffer.alloc(32, 7).toString('base64');

describe('confidential cipher', () => {
  beforeEach(() => {
    process.env.CONFIDENTIAL_DATA_KEY = KEY;
  });

  afterEach(() => {
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });

  it('round-trips strings, numbers, objects and arrays', async () => {
    for (const value of ['12.5 um', 42, { value: 3, unit: 'mil' }, ['a', 'b'], true]) {
      const token = await encryptValue(value, 'form-1:thickness');
      expect(isEncryptedValue(token)).toBe(true);
      expect(await decryptValue(token, 'form-1:thickness')).toEqual(value);
    }
  });

  it('never stores the plaintext in the token', async () => {
    const token = await encryptValue('SECRET-DIE-SPEC', 'form-1:spec');
    expect(token).toMatch(/^enc:v1:/);
    expect(token).not.toContain('SECRET');
  });

  it('uses a fresh IV, so equal values give different tokens', async () => {
    const a = await encryptValue('same', 'f:x');
    const b = await encryptValue('same', 'f:x');
    expect(a).not.toBe(b);
  });

  it('refuses to decrypt a token moved to another field or form', async () => {
    const token = await encryptValue('value', 'form-1:a');
    await expect(decryptValue(token, 'form-1:b')).rejects.toThrow();
    await expect(decryptValue(token, 'form-2:a')).rejects.toThrow();
  });

  it('refuses a tampered token', async () => {
    const token = await encryptValue('value', 'f:a');
    const tampered = token.slice(0, -4) + (token.endsWith('AAAA') ? 'BBBB' : 'AAAA');
    await expect(decryptValue(tampered, 'f:a')).rejects.toThrow();
  });

  it('rejects malformed tokens', async () => {
    await expect(decryptValue('plain text', 'f:a')).rejects.toThrow('Not an encrypted value');
    await expect(decryptValue('enc:v1:onlyiv', 'f:a')).rejects.toThrow('Not an encrypted value');
  });

  it('recognises only well-formed tokens', () => {
    expect(isEncryptedValue('enc:v1:abc:def')).toBe(true);
    expect(isEncryptedValue('enc:v1:abc')).toBe(false);
    expect(isEncryptedValue('hello')).toBe(false);
    expect(isEncryptedValue(12)).toBe(false);
    expect(isEncryptedValue(null)).toBe(false);
  });

  it('round-trips bytes and binds them to their context', async () => {
    const bytes = new TextEncoder().encode('%PDF-1.7 drawing');
    const sealed = await encryptBytes(bytes, 'f:drawing:path');
    expect(sealed.byteLength).toBeGreaterThan(bytes.byteLength);
    expect(new TextDecoder().decode(await decryptBytes(sealed, 'f:drawing:path'))).toBe('%PDF-1.7 drawing');
    await expect(decryptBytes(sealed, 'f:drawing:other')).rejects.toThrow();
  });

  it('fails closed when the key is not configured', async () => {
    delete process.env.CONFIDENTIAL_DATA_KEY;
    await expect(encryptValue('x', 'f:a')).rejects.toBeInstanceOf(ConfidentialKeyMissingError);
    await expect(encryptBytes(new Uint8Array([1]), 'f:a')).rejects.toBeInstanceOf(ConfidentialKeyMissingError);
  });

  it('fails closed when the key is not 256 bits', async () => {
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(16, 1).toString('base64');
    await expect(encryptValue('x', 'f:a')).rejects.toBeInstanceOf(ConfidentialKeyMissingError);
  });
});
