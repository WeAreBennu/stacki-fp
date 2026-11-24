// The profile contact CHECK constraints and the Zod schema in
// src/lib/validation/accountContact.ts must agree, or one layer would accept
// what the other refuses.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EMAIL_PATTERN } from '@/lib/companies/limits';
import { CONTACT_LIMITS } from '@/lib/validation/accountContact';

const sql = readFileSync(
  resolve(import.meta.dirname, '../../../../supabase/migrations/20261121120000_profile_contact_details.sql'),
  'utf8',
);
const LENGTH = /ADD CONSTRAINT profiles_\w+_length CHECK \(char_length\((\w+)\) BETWEEN 1 AND (\d+)\)/g;

describe('profile contact migration (20261121120000)', () => {
  it('limits every contact column exactly as the Zod schema does', () => {
    const limits = Object.fromEntries([...sql.matchAll(LENGTH)].map(([, column, max]) => [column, Number(max)]));
    expect(limits).toEqual(CONTACT_LIMITS);
  });

  it('checks the secondary email with the same pattern as the Zod schema', () => {
    const pattern = sql.match(/secondary_contact_email ~ '([^']+)'/)![1].replaceAll('[:space:]', () => String.raw`\s`);
    expect(pattern).toBe(EMAIL_PATTERN.source);
  });

  it('pairs the secondary name and email, and ties the secondary phone to a name', () => {
    expect(sql).toContain('CHECK ((secondary_contact_name IS NULL) = (secondary_contact_email IS NULL))');
    expect(sql).toContain('CHECK (secondary_contact_phone IS NULL OR secondary_contact_name IS NOT NULL)');
  });
});
