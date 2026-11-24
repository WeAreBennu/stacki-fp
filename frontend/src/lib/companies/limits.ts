// What a company row may hold: the text columns and their length limits,
// mirrored exactly by the CHECK constraints of the companies table
// (supabase/migrations/20261119140000_companies.sql).

export const ADDRESS_KINDS = ['billing', 'shipping'] as const;
export type AddressKind = (typeof ADDRESS_KINDS)[number];

export const ADDRESS_PARTS = ['line1', 'line2', 'city', 'region', 'postal_code', 'country'] as const;
export type AddressPart = (typeof ADDRESS_PARTS)[number];

export type AddressColumn = `${AddressKind}_${AddressPart}`;

const ADDRESS_PART_LIMITS: Record<AddressPart, number> = {
  line1: 200,
  line2: 200,
  city: 100,
  region: 100,
  postal_code: 20,
  country: 100,
};

export const addressColumn = (kind: AddressKind, part: AddressPart): AddressColumn => `${kind}_${part}`;

const addressLimits = (kind: AddressKind) =>
  Object.fromEntries(ADDRESS_PARTS.map((part) => [addressColumn(kind, part), ADDRESS_PART_LIMITS[part]])) as Record<AddressColumn, number>;

export type CompanyTextColumn = 'name' | AddressColumn | 'main_phone' | 'contact_email' | 'notes';

export const COMPANY_TEXT_LIMITS: Record<CompanyTextColumn, number> = {
  name: 200,
  ...addressLimits('billing'),
  ...addressLimits('shipping'),
  main_phone: 50,
  contact_email: 255,
  notes: 2000,
};

// Same pattern as the companies_contact_email_format CHECK ([:space:] there).
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
