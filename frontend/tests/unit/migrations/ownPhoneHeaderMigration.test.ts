// The own phone header migration copies the seed's new Contacts field into
// existing databases. Its field must equal the seed, and sit where the seed
// has it (right after Company phone), or hosted and fresh databases would
// show a different header.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sharedStart } from '@/lib/flows/modules/sharedStart';
import { OWN_PHONE_FIELD_ID } from '@/lib/flows/headerPrefill';

const sql = readFileSync(
  resolve(import.meta.dirname, '../../../../supabase/migrations/20261121130000_build_sheet_own_phone.sql'),
  'utf8',
);
const fields = sharedStart.steps.find((step) => step.id === 'contacts')!.fields;

describe('own phone header migration (20261121130000)', () => {
  it('adds exactly the seed field, after Company phone', () => {
    const field = JSON.parse(sql.match(/own_phone CONSTANT JSONB := '([^']*)'/)![1]);
    const at = fields.findIndex((candidate) => candidate.id === OWN_PHONE_FIELD_ID);
    const afterCompanyPhone = fields.findIndex((candidate) => candidate.id === 'company_phone');
    expect(field).toEqual(fields[at]);
    expect(afterCompanyPhone).toBeGreaterThanOrEqual(0);
    expect(at).toBeGreaterThan(afterCompanyPhone);
    expect(sql).toContain(`a.field->>'id' = 'company_phone'`);
  });
});
