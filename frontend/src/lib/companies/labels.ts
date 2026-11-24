// How each company field reads in forms and error messages.

import { ADDRESS_KINDS, ADDRESS_PARTS, addressColumn, type AddressKind, type AddressPart, type CompanyTextColumn } from './limits';

export const ADDRESS_KIND_LABELS: Record<AddressKind, string> = {
  billing: 'Billing address',
  shipping: 'Shipping address',
};

export const ADDRESS_PART_LABELS: Record<AddressPart, string> = {
  line1: 'Address line 1',
  line2: 'Address line 2',
  city: 'City',
  region: 'State or region',
  postal_code: 'Postal code',
  country: 'Country',
};

const addressLabels = Object.fromEntries(
  ADDRESS_KINDS.flatMap((kind) =>
    ADDRESS_PARTS.map((part) => [addressColumn(kind, part), `${ADDRESS_KIND_LABELS[kind]}: ${ADDRESS_PART_LABELS[part].toLowerCase()}`]),
  ),
);

export const COMPANY_FIELD_LABELS = {
  name: 'Company name',
  ...addressLabels,
  main_phone: 'Main phone',
  contact_email: 'Main contact email',
  notes: 'Notes',
} as Record<CompanyTextColumn, string>;
