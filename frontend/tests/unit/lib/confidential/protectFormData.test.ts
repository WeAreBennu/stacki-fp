import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  isControlledForm,
  encryptFormData,
  decryptFormData,
  redactEncrypted,
  UNREADABLE_VALUE,
  REDACTED_VALUE,
} from '@/lib/confidential/protectFormData';
import { encryptValue, isEncryptedValue } from '@/lib/confidential/cipher';
import type { FormSchema } from '@/lib/forms/types';

const schema = {
  id: 'form-1',
  steps: [
    {
      id: 'die',
      title: 'Die',
      fields: [
        { id: 'thickness', type: 'number', label: 'Thickness', confidential: true },
        { id: 'notes', type: 'text', label: 'Notes' },
        { id: 'drawing', type: 'file', label: 'Drawing', confidential: true },
      ],
    },
  ],
} as unknown as FormSchema;

const plainSchema = { id: 'form-2', steps: [{ id: 's', title: 'S', fields: [{ id: 'a', type: 'text', label: 'A' }] }] } as unknown as FormSchema;

describe('protectFormData', () => {
  beforeEach(() => {
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 3).toString('base64');
  });
  afterEach(() => {
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });

  it('knows whether a form has any confidential field', () => {
    expect(isControlledForm(schema)).toBe(true);
    expect(isControlledForm(plainSchema)).toBe(false);
    expect(isControlledForm({} as FormSchema)).toBe(false);
  });

  it('encrypts only confidential values and leaves the rest readable', async () => {
    const data = { die: { thickness: 150, notes: 'standard', drawing: { path: 'p', name: 'd.pdf', size: 1 } } };
    const out = await encryptFormData(data, schema);
    expect(isEncryptedValue(out.die.thickness)).toBe(true);
    expect(isEncryptedValue(out.die.drawing)).toBe(true);
    expect(out.die.notes).toBe('standard');
    expect(data.die.thickness).toBe(150);
  });

  it('skips empty confidential values and missing steps', async () => {
    const out = await encryptFormData({ die: { thickness: null, drawing: '' } }, schema);
    expect(out).toEqual({ die: { thickness: null, drawing: '' } });
    expect(await encryptFormData({}, schema)).toEqual({});
  });

  it('returns the data untouched for a form with no confidential fields, without needing the key', async () => {
    delete process.env.CONFIDENTIAL_DATA_KEY;
    const data = { s: { a: 'x' } };
    expect(await encryptFormData(data, plainSchema)).toEqual(data);
  });

  it('decrypts every encrypted value and reports which keys were confidential', async () => {
    const stored = await encryptFormData({ die: { thickness: 150, notes: 'n' } }, schema);
    const { data, confidentialKeys } = await decryptFormData(stored, 'form-1');
    expect(data).toEqual({ die: { thickness: 150, notes: 'n' } });
    expect(confidentialKeys).toEqual(['die.thickness']);
  });

  it('shows a placeholder instead of failing when one value cannot be decrypted', async () => {
    const moved = { die: { thickness: await encryptValue(150, 'other-form:die.thickness') } };
    const { data, confidentialKeys } = await decryptFormData(moved, 'form-1');
    expect(data.die.thickness).toBe(UNREADABLE_VALUE);
    expect(confidentialKeys).toEqual(['die.thickness']);
  });

  it('fails loudly rather than hiding values when the key is missing', async () => {
    const stored = await encryptFormData({ die: { thickness: 1 } }, schema);
    delete process.env.CONFIDENTIAL_DATA_KEY;
    await expect(decryptFormData(stored, 'form-1')).rejects.toThrow('not configured');
  });

  it('tolerates empty or non-object form data', async () => {
    expect(await decryptFormData(null, 'form-1')).toEqual({ data: {}, confidentialKeys: [] });
    expect((await decryptFormData({ meta: 'x' } as any, 'form-1')).data).toEqual({ meta: 'x' });
  });

  it('redacts encrypted values anywhere in a nested record', async () => {
    const token = await encryptValue(1, 'f:x');
    expect(redactEncrypted({ a: token, b: { c: [token, 2], d: 'ok' }, e: null })).toEqual({
      a: REDACTED_VALUE,
      b: { c: [REDACTED_VALUE, 2], d: 'ok' },
      e: null,
    });
  });
});
