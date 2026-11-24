// The person-level contact details as the build sheet header holds them
// (#125): "Your phone" and the first secondary contact of the Contacts step.
// Used for "save these changes to my account": the header's values merged
// over the saved ones, and whether that differs from what is saved.
//
// A field the draft has no value for (an older module revision without
// "Your phone", or no secondary contact on this sheet) keeps the saved value:
// leaving the secondary contact off one sheet does not clear it from the
// account. A field the user emptied is saved as empty.

import { CONTACT_COLUMNS, type AccountContact } from '@/lib/validation/accountContact';
import { HEADER_STEP, OWN_PHONE_FIELD_ID } from './headerPrefill';
import type { FlowAnswers } from './types';

type Row = Record<string, unknown>;

// undefined: no value in the header; null: emptied.
function text(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function firstSecondary(step: Row): Row | null {
  const rows = step.secondary_contacts;
  if (step.add_secondary !== 'yes' || !Array.isArray(rows) || rows.length === 0) return null;
  return rows[0] as Row;
}

function headerValues(answers: FlowAnswers): Partial<Record<keyof AccountContact, string | null | undefined>> {
  const step = (answers.start?.[HEADER_STEP] ?? {}) as Row;
  const row = firstSecondary(step);
  const own = { phone: text(step[OWN_PHONE_FIELD_ID]) };
  if (!row) return own;
  return {
    ...own,
    // A row on the sheet is the whole secondary contact: a blank in it is empty.
    secondary_contact_name: text(row.contact_name) ?? null,
    secondary_contact_email: text(row.contact_email) ?? null,
    secondary_contact_phone: text(row.contact_phone) ?? null,
  };
}

export function headerContact(answers: FlowAnswers, saved: AccountContact): AccountContact {
  const values = headerValues(answers);
  const pick = (column: keyof AccountContact) => (values[column] === undefined ? saved[column] : (values[column] as string | null));
  return Object.fromEntries(CONTACT_COLUMNS.map((column) => [column, pick(column)])) as AccountContact;
}

export function headerContactChanged(answers: FlowAnswers, saved: AccountContact): boolean {
  const header = headerContact(answers, saved);
  return CONTACT_COLUMNS.some((column) => header[column] !== saved[column]);
}
