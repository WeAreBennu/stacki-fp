import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { encryptGroupRows, decryptNode, UNREADABLE_VALUE } from '@/lib/confidential/protectRows';
import { encryptValue, isEncryptedValue, ConfidentialKeyMissingError } from '@/lib/confidential/cipher';
import type { FormField } from '@/lib/forms/types';

const group = {
  id: 'rows',
  type: 'group',
  label: 'Rows',
  children: [{ id: 'lot', type: 'text', label: 'Lot', confidential: true }],
} as unknown as FormField;

describe('encryptGroupRows edge cases', () => {
  beforeEach(() => {
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 9).toString('base64');
  });
  afterEach(() => {
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });

  it('returns a non-array value unchanged', async () => {
    expect(await encryptGroupRows(group, 'not rows', 'w.rows', 'f')).toBe('not rows');
    expect(await encryptGroupRows(group, undefined, 'w.rows', 'f')).toBeUndefined();
  });

  it('returns rows unchanged when no child is confidential', async () => {
    const plain = { ...group, children: [{ id: 'lot', type: 'text', label: 'Lot' }] } as unknown as FormField;
    const rows = [{ lot: 'A' }];
    expect(await encryptGroupRows(plain, rows, 'w.rows', 'f')).toBe(rows);
  });

  it('passes non-object rows through unchanged', async () => {
    const out = (await encryptGroupRows(group, ['raw', { lot: 'A' }], 'w.rows', 'f')) as Array<Record<string, unknown>>;
    expect(out[0]).toBe('raw');
    expect(isEncryptedValue(out[1].lot)).toBe(true);
  });

  it('treats a group with no children as having no confidential children', async () => {
    const bare = { id: 'rows', type: 'group', label: 'Rows' } as unknown as FormField;
    const rows = [{ lot: 'A' }];
    expect(await encryptGroupRows(bare, rows, 'w.rows', 'f')).toBe(rows);
  });
});

describe('decryptNode edge cases', () => {
  beforeEach(() => {
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 9).toString('base64');
  });
  afterEach(() => {
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });

  it('returns plain scalars and nulls unchanged and records no keys', async () => {
    const found: string[] = [];
    expect(await decryptNode(5, 'k', 'f', found)).toBe(5);
    expect(await decryptNode(null, 'k', 'f', found)).toBeNull();
    expect(found).toEqual([]);
  });

  it('decrypts values nested in arrays and objects and records their keys', async () => {
    const enc = await encryptValue('secret', 'f:w.rows.nested[0].lot');
    const found: string[] = [];
    const out = await decryptNode({ nested: [{ lot: enc }] }, 'w.rows', 'f', found);
    expect(out).toEqual({ nested: [{ lot: 'secret' }] });
    expect(found).toEqual(['w.rows.nested[0].lot']);
  });

  it('shows an unreadable marker when the ciphertext is bound to another key path', async () => {
    const enc = await encryptValue('secret', 'f:other.key');
    const found: string[] = [];
    expect(await decryptNode(enc, 'w.rows[0].lot', 'f', found)).toBe(UNREADABLE_VALUE);
  });

  it('rethrows when the confidential key is missing', async () => {
    const enc = await encryptValue('secret', 'f:w.rows[0].lot');
    delete process.env.CONFIDENTIAL_DATA_KEY;
    await expect(decryptNode(enc, 'w.rows[0].lot', 'f', [])).rejects.toBeInstanceOf(ConfidentialKeyMissingError);
  });
});
