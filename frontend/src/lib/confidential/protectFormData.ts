// Encrypts the values of confidential fields in form_data before it is
// stored, and decrypts them for users allowed to see them. form_data is
// { step_id: { field_id: value } }; each value is bound to
// "<form id>:<step id>.<field id>" so it only decrypts in its own place.
// Group fields hold arrays of row objects; their confidential children are
// encrypted per row (see protectRows.ts).

import type { FormSchema } from '@/lib/forms/types';
import { encryptValue, isEncryptedValue } from './cipher';
import { decryptNode, encryptGroupRows } from './protectRows';

type FormData = Record<string, Record<string, any>>;

export { UNREADABLE_VALUE } from './protectRows';
export const REDACTED_VALUE = '[Confidential]';

const context = (formId: string, key: string) => `${formId}:${key}`;
const isEmpty = (value: unknown) => value === undefined || value === null || value === '';

export function isControlledForm(schema: Pick<FormSchema, 'steps'>): boolean {
  return (schema.steps ?? []).some((step) =>
    step.fields.some((field) => field.confidential || (field.children ?? []).some((c) => c.confidential))
  );
}

export async function encryptFormData(data: FormData, schema: FormSchema): Promise<FormData> {
  if (!isControlledForm(schema)) return data;
  const out: FormData = { ...data };
  for (const step of schema.steps) {
    if (!out[step.id]) continue;
    const stepData = { ...out[step.id] };
    for (const field of step.fields) {
      const key = `${step.id}.${field.id}`;
      if (field.type === 'group') {
        stepData[field.id] = await encryptGroupRows(field, stepData[field.id], key, schema.id);
        continue;
      }
      if (!field.confidential || isEmpty(stepData[field.id])) continue;
      stepData[field.id] = await encryptValue(stepData[field.id], context(schema.id, key));
    }
    out[step.id] = stepData;
  }
  return out;
}

export async function decryptFormData(
  data: FormData | null,
  formId: string
): Promise<{ data: FormData; confidentialKeys: string[] }> {
  const out: FormData = { ...(data || {}) };
  const confidentialKeys: string[] = [];
  for (const [stepId, stepData] of Object.entries(out)) {
    if (!stepData || typeof stepData !== 'object') continue;
    const next: Record<string, any> = {};
    for (const [fieldId, value] of Object.entries(stepData)) {
      next[fieldId] = await decryptNode(value, `${stepId}.${fieldId}`, formId, confidentialKeys);
    }
    out[stepId] = next;
  }
  return { data: out, confidentialKeys };
}

// For views that never show confidential values (e.g. the audit log).
export function redactEncrypted(value: unknown): any {
  if (isEncryptedValue(value)) return REDACTED_VALUE;
  if (Array.isArray(value)) return value.map(redactEncrypted);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, redactEncrypted(v)]));
  }
  return value;
}
