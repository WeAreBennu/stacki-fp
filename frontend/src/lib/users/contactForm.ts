// The contact details (#125) as the My account form sees them: the inputs,
// in order, and how a loaded account maps onto them (null shows as empty).

import type { AccountContact, ContactColumn } from '@/lib/validation/accountContact';

export type ContactValues = Record<ContactColumn, string>;

export interface ContactFieldSpec {
  name: ContactColumn;
  label: string;
  type: 'tel' | 'email' | 'text';
  autoComplete: string;
}

export const OWN_PHONE_FIELD: ContactFieldSpec = { name: 'phone', label: 'Your phone', type: 'tel', autoComplete: 'tel' };

// autoComplete "off": these are someone else's details, not the user's.
export const SECONDARY_FIELDS: readonly ContactFieldSpec[] = [
  { name: 'secondary_contact_name', label: 'Secondary contact name', type: 'text', autoComplete: 'off' },
  { name: 'secondary_contact_email', label: 'Secondary contact email', type: 'email', autoComplete: 'off' },
  { name: 'secondary_contact_phone', label: 'Secondary contact phone', type: 'tel', autoComplete: 'off' },
];

export function contactValues(data: Partial<AccountContact>): ContactValues {
  const all = [OWN_PHONE_FIELD, ...SECONDARY_FIELDS];
  return Object.fromEntries(all.map(({ name }) => [name, data[name] ?? ''])) as ContactValues;
}
