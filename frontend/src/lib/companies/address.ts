// A company address as text: the lines, then "city, region postal code",
// then the country, leaving out every part that is empty.

import { addressColumn, type AddressColumn, type AddressKind, type AddressPart } from './limits';

type Address = Record<AddressColumn, string | null>;

const join = (parts: (string | null)[], separator: string) => parts.filter(Boolean).join(separator);

export function formatAddress(company: Address, kind: AddressKind): string | null {
  const part = (name: AddressPart) => company[addressColumn(kind, name)];
  const cityLine = join([part('city'), join([part('region'), part('postal_code')], ' ')], ', ');
  return join([part('line1'), part('line2'), cityLine, part('country')], '\n') || null;
}

// The address a build sheet header shows: billing, else shipping.
export function mainAddress(company: Address): string | null {
  return formatAddress(company, 'billing') ?? formatAddress(company, 'shipping');
}
