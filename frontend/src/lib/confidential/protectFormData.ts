// Encrypts the values of confidential fields in form_data before it is
// stored, and decrypts them for users allowed to see them. form_data is
// { step_id: { field_id: value } }; each value is bound to
// "<form id>:<step id>.<field id>" so it only decrypts in its own place.

import type { FormSchema } from '@/lib/forms/types';
import { decryptValue, encryptValue, isEncryptedValue, ConfidentialKeyMissingError } from './cipher';

type FormData = Record<string, Record<string, any>>;

export const UNREADABLE_VALUE = '[Encrypted value could not be decrypted]';
export const REDACTED_VALUE = '[Confidential]';

const context = (formId: string, key: string) => `${formId}:${key}`;
const isEmpty = (value: unknown) => value === undefined || value === null || value === '';

export function isControlledForm(schema: Pick<FormSchema, 'steps'>): boolean {
  return (schema.steps ?? []).some((step) => step.fields.some((field) => field.confidential));
}

export async function encryptFormData(data: FormData, schema: FormSchema): Promise<FormData> {
  if (!isControlledForm(schema)) return data;
  const out: FormData = { ...data };
  for (const step of schema.steps) {
    if (!out[step.id]) continue;
    const stepData = { ...out[step.id] };
    for (const field of step.fields) {
      if (!field.confidential || isEmpty(stepData[field.id])) continue;
      stepData[field.id] = await encryptValue(stepData[field.id], context(schema.id, `${step.id}.${field.id}`));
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
    const next = { ...stepData };
    for (const [fieldId, value] of Object.entries(next)) {
      if (!isEncryptedValue(value)) continue;
      const key = `${stepId}.${fieldId}`;
      confidentialKeys.push(key);
      next[fieldId] = await decryptValue(value, context(formId, key)).catch((error) => {
        if (error instanceof ConfidentialKeyMissingError) throw error;
        return UNREADABLE_VALUE;
      });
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
