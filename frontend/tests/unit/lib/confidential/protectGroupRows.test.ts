import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { encryptFormData, decryptFormData, redactEncrypted, REDACTED_VALUE } from '@/lib/confidential/protectFormData';
import { isEncryptedValue } from '@/lib/confidential/cipher';
import type { FormSchema } from '@/lib/forms/types';

// A repeatable group whose child field is ITAR controlled. Each row is an
// object keyed by child field id; the confidential child must be encrypted
// per row, otherwise group values would be stored in plaintext.
const schema = {
  id: 'form-g',
  steps: [
    {
      id: 'wafers',
      title: 'Wafers',
      fields: [
        {
          id: 'rows',
          type: 'group',
          label: 'Wafer rows',
          minRows: 1,
          maxRows: 25,
          children: [
            { id: 'lot', type: 'text', label: 'Lot', confidential: true },
            { id: 'qty', type: 'number', label: 'Qty' },
          ],
        },
      ],
    },
  ],
} as unknown as FormSchema;

describe('protectFormData with group rows', () => {
  beforeEach(() => {
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 5).toString('base64');
  });
  afterEach(() => {
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });

  it('encrypts confidential child values in every row and leaves other children readable', async () => {
    const data = {
      wafers: {
        rows: [
          { lot: 'LOT-A', qty: 2 },
          { lot: 'LOT-B', qty: 3 },
        ],
      },
    };
    const out = await encryptFormData(data, schema);
    const rows = out.wafers.rows as Array<Record<string, unknown>>;
    expect(isEncryptedValue(rows[0].lot)).toBe(true);
    expect(isEncryptedValue(rows[1].lot)).toBe(true);
    expect(rows[0].qty).toBe(2);
    expect(rows[1].qty).toBe(3);
    // The input is not mutated.
    expect(data.wafers.rows[0].lot).toBe('LOT-A');
  });

  it('skips empty confidential child values inside rows', async () => {
    const out = await encryptFormData({ wafers: { rows: [{ lot: '', qty: 1 }] } }, schema);
    expect((out.wafers.rows as Array<Record<string, unknown>>)[0].lot).toBe('');
  });

  it('decrypts confidential child values back per row', async () => {
    const encrypted = await encryptFormData({ wafers: { rows: [{ lot: 'LOT-A', qty: 2 }] } }, schema);
    const { data, confidentialKeys } = await decryptFormData(encrypted, 'form-g');
    expect((data.wafers.rows as Array<Record<string, unknown>>)[0]).toEqual({ lot: 'LOT-A', qty: 2 });
    expect(confidentialKeys).toEqual(['wafers.rows[0].lot']);
  });

  it('redacts encrypted child values for list views', async () => {
    const encrypted = await encryptFormData({ wafers: { rows: [{ lot: 'LOT-A', qty: 2 }] } }, schema);
    const redacted = redactEncrypted(encrypted) as { wafers: { rows: Array<Record<string, unknown>> } };
    expect(redacted.wafers.rows[0].lot).toBe(REDACTED_VALUE);
    expect(redacted.wafers.rows[0].qty).toBe(2);
  });
});
