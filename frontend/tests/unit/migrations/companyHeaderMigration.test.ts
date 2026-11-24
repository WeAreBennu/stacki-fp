// The company header migration copies the seed's new Contacts fields into
// existing databases. Its fields and step description must equal the seed,
// or hosted and fresh databases would show a different header.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sharedStart } from '@/lib/flows/modules/sharedStart';
import { HEADER_FIELD_IDS } from '@/lib/flows/headerPrefill';

const sql = readFileSync(
  resolve(import.meta.dirname, '../../../../supabase/migrations/20261119150000_build_sheet_company_header.sql'),
  'utf8',
);
const contacts = sharedStart.steps.find((step) => step.id === 'contacts')!;

const constant = (name: string) => sql.match(new RegExp(`${name} CONSTANT [A-Z]+ := '((?:[^']|'')*)'`))![1].replace(/''/g, "'");

describe('company header migration (20261119150000)', () => {
  it('adds exactly the seed header fields, first in the Contacts step', () => {
    const fields = JSON.parse(constant('header_fields'));
    expect(fields).toEqual(contacts.fields.slice(0, fields.length));
    expect(fields.map((field: { id: string }) => field.id)).toEqual(HEADER_FIELD_IDS);
  });

  it('sets a step description (later updated by 20261124120000)', () => {
    expect(constant('step_description')).toContain('Your company details');
  });
});
