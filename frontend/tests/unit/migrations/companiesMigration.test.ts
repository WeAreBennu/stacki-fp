// The companies table's CHECK constraints and the Zod limits in
// src/lib/companies/limits.ts must agree, or one layer would accept what the
// other refuses.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMPANY_TEXT_LIMITS, EMAIL_PATTERN } from '@/lib/companies/limits';

const sql = readFileSync(resolve(import.meta.dirname, '../../../../supabase/migrations/20261119140000_companies.sql'), 'utf8');
const LENGTH = /CONSTRAINT companies_(\w+)_length CHECK \(char_length\((\w+)\) BETWEEN 1 AND (\d+)\)/g;

function sqlLimits(): Record<string, number> {
  return Object.fromEntries([...sql.matchAll(LENGTH)].map(([, , column, max]) => [column, Number(max)]));
}

describe('companies migration (20261119140000)', () => {
  it('limits every text column exactly as the Zod schema does', () => {
    expect(sqlLimits()).toEqual(COMPANY_TEXT_LIMITS);
  });

  it('checks the contact email with the same pattern as the Zod schema', () => {
    const pattern = sql.match(/contact_email ~ '([^']+)'/)![1].replaceAll('[:space:]', () => String.raw`\s`);
    expect(pattern).toBe(EMAIL_PATTERN.source);
  });
});
