// The own name and email header migration copies the seed's new Contacts
// fields and updated description into existing databases (#222). Its fields
// and step description must equal the seed, and sit just before Your phone (a
// later migration puts Company email after Company phone), or hosted and fresh databases would show a different header.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sharedStart } from '@/lib/flows/modules/sharedStart';
import { OWN_EMAIL_FIELD_ID, OWN_NAME_FIELD_ID, OWN_PHONE_FIELD_ID } from '@/lib/flows/headerPrefill';

const sql = readFileSync(
  resolve(import.meta.dirname, '../../../../supabase/migrations/20261124120000_build_sheet_own_name_email.sql'),
  'utf8',
);
const contacts = sharedStart.steps.find((step) => step.id === 'contacts')!;
const fields = contacts.fields;

const constant = (name: string) => sql.match(new RegExp(`${name} CONSTANT [A-Z]+ := '((?:[^']|'')*)'`))![1].replace(/''/g, "'");

describe('own name and email header migration (20261124120000)', () => {
  it('adds exactly the seed fields, after Company phone and right before Your phone', () => {
    const added = JSON.parse(constant('own_identity_fields'));
    const at = fields.findIndex((candidate) => candidate.id === OWN_NAME_FIELD_ID);
    expect(added).toEqual(fields.slice(at, at + 2));
    expect(added.map((field: { id: string }) => field.id)).toEqual([OWN_NAME_FIELD_ID, OWN_EMAIL_FIELD_ID]);
    expect(fields.slice(0, at).map((field) => field.id)).toContain('company_phone');
    expect(fields[at + 2].id).toBe(OWN_PHONE_FIELD_ID);
    expect(sql).toContain(`a.field->>'id' = 'company_phone'`);
  });

  it('sets the seed step description', () => {
    expect(constant('step_description')).toBe(contacts.description);
  });
});
