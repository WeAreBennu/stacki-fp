// Encryption of confidential child fields inside repeatable group rows.
// A group value is an array of row objects keyed by child field id. Each
// confidential child is bound to "<form id>:<step>.<group>[<row>].<child>"
// so a ciphertext cannot be moved to another row or field.

import type { FormField } from '@/lib/forms/types';
import { decryptValue, encryptValue, isEncryptedValue, ConfidentialKeyMissingError } from './cipher';

export const UNREADABLE_VALUE = '[Encrypted value could not be decrypted]';

const isEmpty = (value: unknown) => value === undefined || value === null || value === '';
const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export async function encryptGroupRows(
  field: FormField,
  rows: unknown,
  key: string,
  formId: string
): Promise<unknown> {
  if (!Array.isArray(rows)) return rows;
  const children = (field.children ?? []).filter((child) => child.confidential);
  if (children.length === 0) return rows;

  const out: unknown[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!isPlainObject(row)) {
      out.push(row);
      continue;
    }
    const next: Record<string, unknown> = { ...row };
    for (const child of children) {
      if (isEmpty(next[child.id])) continue;
      next[child.id] = await encryptValue(next[child.id], `${formId}:${key}[${i}].${child.id}`);
    }
    out.push(next);
  }
  return out;
}

// Decrypts any encrypted value in a stored value, recursing into arrays
// (group rows) and plain objects. `found` collects the context keys seen.
export async function decryptNode(
  value: unknown,
  key: string,
  formId: string,
  found: string[]
): Promise<unknown> {
  if (isEncryptedValue(value)) {
    found.push(key);
    return decryptValue(value, `${formId}:${key}`).catch((error) => {
      if (error instanceof ConfidentialKeyMissingError) throw error;
      return UNREADABLE_VALUE;
    });
  }
  if (Array.isArray(value)) {
    const out: unknown[] = [];
    for (let i = 0; i < value.length; i++) {
      out.push(await decryptNode(value[i], `${key}[${i}]`, formId, found));
    }
    return out;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = await decryptNode(v, `${key}.${k}`, formId, found);
    }
    return out;
  }
  return value;
}
